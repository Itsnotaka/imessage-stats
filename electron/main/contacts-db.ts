import Database from "better-sqlite3";
import { homedir } from "os";
import { existsSync, readdirSync, readFileSync } from "fs";
import { join } from "path";

const CONTACTS_DB_PATH = join(homedir(), "Library/Application Support/AddressBook/Sources");

export interface Contact {
  id: string;
  firstName: string | null;
  lastName: string | null;
  fullName: string;
  phones: string[];
  emails: string[];
  photoPath: string | null;
  photoData: string | null;
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

function normalizeEmail(email: string): string {
  return email.toLowerCase().trim();
}

function findAddressBookDb(): string | null {
  if (!existsSync(CONTACTS_DB_PATH)) return null;

  try {
    const sources = readdirSync(CONTACTS_DB_PATH);
    for (const source of sources) {
      const dbPath = join(CONTACTS_DB_PATH, source, "AddressBook-v22.abcddb");
      if (existsSync(dbPath)) {
        return dbPath;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function getContacts(): Promise<Contact[]> {
  const dbPath = findAddressBookDb();
  if (!dbPath) return [];

  try {
    const db = new Database(dbPath, { readonly: true });

    const records = db
      .prepare(`
      SELECT 
        r.Z_PK as id,
        r.ZFIRSTNAME as firstName,
        r.ZLASTNAME as lastName,
        r.ZORGANIZATION as organization
      FROM ZABCDRECORD r
      WHERE r.ZFIRSTNAME IS NOT NULL OR r.ZLASTNAME IS NOT NULL OR r.ZORGANIZATION IS NOT NULL
    `)
      .all() as {
      id: number;
      firstName: string | null;
      lastName: string | null;
      organization: string | null;
    }[];

    const contacts: Contact[] = [];

    for (const record of records) {
      const phones = db
        .prepare(`
        SELECT ZFULLNUMBER as phone FROM ZABCDPHONENUMBER WHERE ZOWNER = ?
      `)
        .all(record.id) as { phone: string }[];

      const emails = db
        .prepare(`
        SELECT ZADDRESS as email FROM ZABCDEMAILADDRESS WHERE ZOWNER = ?
      `)
        .all(record.id) as { email: string }[];

      const fullName =
        [record.firstName, record.lastName].filter(Boolean).join(" ") ||
        record.organization ||
        "Unknown";

      let photoData: string | null = null;
      try {
        const imagesPath = dbPath.replace("AddressBook-v22.abcddb", "Images");
        const photoFilename = `${record.id}.abcdp`;
        const photoPath = join(imagesPath, photoFilename);

        if (existsSync(photoPath)) {
          const imageBuffer = readFileSync(photoPath);
          photoData = `data:image/jpeg;base64,${imageBuffer.toString("base64")}`;
        }
      } catch {
        // Photo not available
      }

      contacts.push({
        id: String(record.id),
        firstName: record.firstName,
        lastName: record.lastName,
        fullName,
        phones: phones.map((p) => p.phone).filter(Boolean),
        emails: emails.map((e) => e.email).filter(Boolean),
        photoPath: null,
        photoData,
      });
    }

    db.close();
    return contacts;
  } catch (e) {
    console.error("Failed to read contacts:", e);
    return [];
  }
}

let contactCache: Map<string, Contact> | null = null;

export async function buildContactLookup(): Promise<Map<string, Contact>> {
  if (contactCache) return contactCache;

  const contacts = await getContacts();
  const lookup = new Map<string, Contact>();

  for (const contact of contacts) {
    for (const phone of contact.phones) {
      const normalized = normalizePhone(phone);
      if (normalized.length >= 10) {
        lookup.set(normalized, contact);
        lookup.set("+1" + normalized, contact);
        lookup.set(phone, contact);
      }
    }
    for (const email of contact.emails) {
      lookup.set(normalizeEmail(email), contact);
      lookup.set(email, contact);
    }
  }

  contactCache = lookup;
  return lookup;
}

export function clearContactCache(): void {
  contactCache = null;
}

export async function resolveContact(identifier: string): Promise<Contact | null> {
  const lookup = await buildContactLookup();

  if (lookup.has(identifier)) {
    return lookup.get(identifier) || null;
  }

  const normalized = identifier.includes("@")
    ? normalizeEmail(identifier)
    : normalizePhone(identifier);

  return lookup.get(normalized) || null;
}

export interface ResolvedContactStats {
  contact: string;
  displayName: string;
  photoData: string | null;
  total: number;
  sent: number;
  received: number;
  firstMessageDate: string | null;
  lastMessageDate: string | null;
}

export async function resolveContactStats(
  stats: {
    contact: string;
    total: number;
    sent: number;
    received: number;
    first_message_date: string | null;
    last_message_date: string | null;
  }[],
): Promise<ResolvedContactStats[]> {
  const lookup = await buildContactLookup();

  // Group stats by resolved contact ID to merge same-person entries
  const mergedStats = new Map<
    string,
    {
      contactId: string;
      identifiers: string[];
      displayName: string;
      photoData: string | null;
      total: number;
      sent: number;
      received: number;
      firstMessageDate: string | null;
      lastMessageDate: string | null;
    }
  >();

  for (const s of stats) {
    const resolved =
      lookup.get(s.contact) ||
      lookup.get(normalizePhone(s.contact)) ||
      lookup.get(normalizeEmail(s.contact));

    // Use contact ID as merge key, or the raw identifier if not resolved
    const mergeKey = resolved?.id || s.contact;
    const existing = mergedStats.get(mergeKey);

    if (existing) {
      // Merge stats for same person
      existing.identifiers.push(s.contact);
      existing.total += s.total;
      existing.sent += s.sent;
      existing.received += s.received;

      // Keep earliest first message date
      if (s.first_message_date) {
        if (
          !existing.firstMessageDate ||
          new Date(s.first_message_date) < new Date(existing.firstMessageDate)
        ) {
          existing.firstMessageDate = s.first_message_date;
        }
      }

      // Keep latest last message date
      if (s.last_message_date) {
        if (
          !existing.lastMessageDate ||
          new Date(s.last_message_date) > new Date(existing.lastMessageDate)
        ) {
          existing.lastMessageDate = s.last_message_date;
        }
      }
    } else {
      mergedStats.set(mergeKey, {
        contactId: mergeKey,
        identifiers: [s.contact],
        displayName: resolved?.fullName || formatPhoneNumber(s.contact),
        photoData: resolved?.photoData || null,
        total: s.total,
        sent: s.sent,
        received: s.received,
        firstMessageDate: s.first_message_date,
        lastMessageDate: s.last_message_date,
      });
    }
  }

  // Convert to array and sort by total messages
  return Array.from(mergedStats.values())
    .sort((a, b) => b.total - a.total)
    .map((m) => ({
      contact: m.identifiers[0], // Primary identifier
      displayName: m.displayName,
      photoData: m.photoData,
      total: m.total,
      sent: m.sent,
      received: m.received,
      firstMessageDate: m.firstMessageDate,
      lastMessageDate: m.lastMessageDate,
    }));
}

function formatPhoneNumber(identifier: string): string {
  if (identifier.includes("@")) {
    return identifier;
  }

  const digits = identifier.replace(/\D/g, "");
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}`;
  }

  return identifier;
}

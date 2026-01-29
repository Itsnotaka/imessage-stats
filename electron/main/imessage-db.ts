import Database from "better-sqlite3";
import { homedir } from "os";
import { existsSync, accessSync, constants } from "fs";
import { join } from "path";

const CHAT_DB_PATH = join(homedir(), "Library/Messages/chat.db");

function getDb(): Database.Database | null {
  try {
    if (!existsSync(CHAT_DB_PATH)) return null;
    accessSync(CHAT_DB_PATH, constants.R_OK);
    return new Database(CHAT_DB_PATH, { readonly: true });
  } catch {
    return null;
  }
}

export interface PermissionStatus {
  has_full_disk_access: boolean;
  chat_db_exists: boolean;
}

export async function checkPermissions(): Promise<PermissionStatus> {
  const exists = existsSync(CHAT_DB_PATH);
  let hasAccess = false;

  if (exists) {
    try {
      accessSync(CHAT_DB_PATH, constants.R_OK);
      const db = new Database(CHAT_DB_PATH, { readonly: true });
      db.prepare("SELECT 1 FROM message LIMIT 1").get();
      db.close();
      hasAccess = true;
    } catch {
      hasAccess = false;
    }
  }

  return {
    has_full_disk_access: hasAccess,
    chat_db_exists: exists,
  };
}

export interface MessageStats {
  total_messages: number;
  sent_messages: number;
  received_messages: number;
  total_contacts: number;
  first_message_date: string | null;
  last_message_date: string | null;
  avg_messages_per_day: number;
  total_attachments: number;
  total_group_chats: number;
  total_words: number;
  busiest_hour: number;
  busiest_hour_count: number;
  busiest_day_of_week: number;
  busiest_day_count: number;
  longest_streak_days: number;
  most_active_date: string | null;
  most_active_date_count: number;
}

export async function getStats(): Promise<MessageStats> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const total = db.prepare(`SELECT COUNT(*) as count FROM message`).get() as { count: number };
    const sent = db.prepare(`SELECT COUNT(*) as count FROM message WHERE is_from_me = 1`).get() as {
      count: number;
    };
    const received = db
      .prepare(`SELECT COUNT(*) as count FROM message WHERE is_from_me = 0`)
      .get() as { count: number };

    const contacts = db
      .prepare(`
      SELECT COUNT(DISTINCT handle_id) as count FROM message WHERE handle_id > 0
    `)
      .get() as { count: number };

    const dateRange = db
      .prepare(`
      SELECT 
        datetime(MIN(date)/1000000000 + 978307200, 'unixepoch', 'localtime') as first_date,
        datetime(MAX(date)/1000000000 + 978307200, 'unixepoch', 'localtime') as last_date
      FROM message
    `)
      .get() as { first_date: string | null; last_date: string | null };

    const attachments = db.prepare(`SELECT COUNT(*) as count FROM attachment`).get() as {
      count: number;
    };

    const groupChats = db
      .prepare(`
      SELECT COUNT(DISTINCT chat_id) as count 
      FROM chat_message_join cmj
      JOIN chat c ON cmj.chat_id = c.ROWID
      WHERE c.style = 43
    `)
      .get() as { count: number };

    const words = db
      .prepare(`
      SELECT SUM(LENGTH(text) - LENGTH(REPLACE(text, ' ', '')) + 1) as count 
      FROM message WHERE text IS NOT NULL AND text != ''
    `)
      .get() as { count: number };

    const busiestHour = db
      .prepare(`
      SELECT 
        CAST(strftime('%H', datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime')) AS INTEGER) as hour,
        COUNT(*) as count
      FROM message
      GROUP BY hour
      ORDER BY count DESC
      LIMIT 1
    `)
      .get() as { hour: number; count: number } | undefined;

    const busiestDay = db
      .prepare(`
      SELECT 
        CAST(strftime('%w', datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime')) AS INTEGER) as day,
        COUNT(*) as count
      FROM message
      GROUP BY day
      ORDER BY count DESC
      LIMIT 1
    `)
      .get() as { day: number; count: number } | undefined;

    const mostActiveDate = db
      .prepare(`
      SELECT 
        date(datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime')) as active_date,
        COUNT(*) as count
      FROM message
      GROUP BY active_date
      ORDER BY count DESC
      LIMIT 1
    `)
      .get() as { active_date: string; count: number } | undefined;

    const dayCount = db
      .prepare(`
      SELECT COUNT(DISTINCT date(datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime'))) as days
      FROM message
    `)
      .get() as { days: number };

    db.close();

    return {
      total_messages: total.count,
      sent_messages: sent.count,
      received_messages: received.count,
      total_contacts: contacts.count,
      first_message_date: dateRange.first_date,
      last_message_date: dateRange.last_date,
      avg_messages_per_day: dayCount.days > 0 ? Math.round(total.count / dayCount.days) : 0,
      total_attachments: attachments.count,
      total_group_chats: groupChats.count,
      total_words: words.count || 0,
      busiest_hour: busiestHour?.hour ?? 0,
      busiest_hour_count: busiestHour?.count ?? 0,
      busiest_day_of_week: busiestDay?.day ?? 0,
      busiest_day_count: busiestDay?.count ?? 0,
      longest_streak_days: 0, // Complex calculation, simplified
      most_active_date: mostActiveDate?.active_date ?? null,
      most_active_date_count: mostActiveDate?.count ?? 0,
    };
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface ContactStats {
  contact: string;
  display_name: string | null;
  total: number;
  sent: number;
  received: number;
  first_message_date: string | null;
  last_message_date: string | null;
  avg_response_time_hours: number | null;
  is_group_chat: boolean;
}

export async function getTopContacts(limit: number): Promise<ContactStats[]> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const contacts = db
      .prepare(`
      SELECT 
        h.id as contact,
        h.id as display_name,
        COUNT(*) as total,
        SUM(CASE WHEN m.is_from_me = 1 THEN 1 ELSE 0 END) as sent,
        SUM(CASE WHEN m.is_from_me = 0 THEN 1 ELSE 0 END) as received,
        datetime(MIN(m.date)/1000000000 + 978307200, 'unixepoch', 'localtime') as first_message_date,
        datetime(MAX(m.date)/1000000000 + 978307200, 'unixepoch', 'localtime') as last_message_date
      FROM message m
      JOIN handle h ON m.handle_id = h.ROWID
      GROUP BY h.id
      ORDER BY total DESC
      LIMIT ?
    `)
      .all(limit) as ContactStats[];

    db.close();
    return contacts.map((c) => ({ ...c, avg_response_time_hours: null, is_group_chat: false }));
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface MonthlyStats {
  month: string;
  count: number;
}

export async function getMonthlyStats(): Promise<MonthlyStats[]> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const stats = db
      .prepare(`
      SELECT 
        strftime('%Y-%m', datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime')) as month,
        COUNT(*) as count
      FROM message
      GROUP BY month
      ORDER BY month DESC
      LIMIT 12
    `)
      .all() as MonthlyStats[];

    db.close();
    return stats.reverse();
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface HourlyStats {
  hour: number;
  count: number;
}

export async function getHourlyStats(): Promise<HourlyStats[]> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const stats = db
      .prepare(`
      SELECT 
        CAST(strftime('%H', datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime')) AS INTEGER) as hour,
        COUNT(*) as count
      FROM message
      GROUP BY hour
      ORDER BY hour
    `)
      .all() as HourlyStats[];

    db.close();
    return stats;
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface DayOfWeekStats {
  day: number;
  count: number;
}

export async function getDayOfWeekStats(): Promise<DayOfWeekStats[]> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const stats = db
      .prepare(`
      SELECT 
        CAST(strftime('%w', datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime')) AS INTEGER) as day,
        COUNT(*) as count
      FROM message
      GROUP BY day
      ORDER BY day
    `)
      .all() as DayOfWeekStats[];

    db.close();
    return stats;
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface WrappedStats {
  top_contact_name: string | null;
  top_contact_messages: number;
  top_emojis: [string, number][];
  late_night_messages: number;
  early_bird_messages: number;
  weekend_messages: number;
  weekday_messages: number;
  you_started_convos: number;
  they_started_convos: number;
  avg_response_time_mins: number | null;
  longest_convo_messages: number;
  longest_convo_contact: string | null;
  double_texts_sent: number;
  total_photos_sent: number;
  most_active_month: string | null;
  most_active_month_count: number;
  texting_personality: string;
  peak_hour: number;
  ghost_count: number;
  avg_message_length: number;
}

export async function getWrappedStats(): Promise<WrappedStats> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    // Top contact
    const topContact = db
      .prepare(`
      SELECT h.id as contact, COUNT(*) as count
      FROM message m
      JOIN handle h ON m.handle_id = h.ROWID
      GROUP BY h.id
      ORDER BY count DESC
      LIMIT 1
    `)
      .get() as { contact: string; count: number } | undefined;

    // Late night (11pm - 4am)
    const lateNight = db
      .prepare(`
      SELECT COUNT(*) as count FROM message
      WHERE CAST(strftime('%H', datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime')) AS INTEGER) >= 23
         OR CAST(strftime('%H', datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime')) AS INTEGER) < 4
    `)
      .get() as { count: number };

    // Early bird (5am - 7am)
    const earlyBird = db
      .prepare(`
      SELECT COUNT(*) as count FROM message
      WHERE CAST(strftime('%H', datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime')) AS INTEGER) BETWEEN 5 AND 7
    `)
      .get() as { count: number };

    // Weekend vs weekday
    const weekend = db
      .prepare(`
      SELECT COUNT(*) as count FROM message
      WHERE CAST(strftime('%w', datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime')) AS INTEGER) IN (0, 6)
    `)
      .get() as { count: number };

    const weekday = db
      .prepare(`
      SELECT COUNT(*) as count FROM message
      WHERE CAST(strftime('%w', datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime')) AS INTEGER) BETWEEN 1 AND 5
    `)
      .get() as { count: number };

    // Convos started
    const youStarted = db
      .prepare(`
      SELECT COUNT(*) as count FROM message WHERE is_from_me = 1
    `)
      .get() as { count: number };

    const theyStarted = db
      .prepare(`
      SELECT COUNT(*) as count FROM message WHERE is_from_me = 0
    `)
      .get() as { count: number };

    // Photos sent
    const photosSent = db
      .prepare(`
      SELECT COUNT(*) as count FROM attachment
      WHERE mime_type LIKE 'image/%'
    `)
      .get() as { count: number };

    // Most active month
    const activeMonth = db
      .prepare(`
      SELECT 
        strftime('%Y-%m', datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime')) as month,
        COUNT(*) as count
      FROM message
      GROUP BY month
      ORDER BY count DESC
      LIMIT 1
    `)
      .get() as { month: string; count: number } | undefined;

    // Peak hour
    const peakHour = db
      .prepare(`
      SELECT 
        CAST(strftime('%H', datetime(date/1000000000 + 978307200, 'unixepoch', 'localtime')) AS INTEGER) as hour,
        COUNT(*) as count
      FROM message
      GROUP BY hour
      ORDER BY count DESC
      LIMIT 1
    `)
      .get() as { hour: number; count: number } | undefined;

    // Average message length
    const avgLength = db
      .prepare(`
      SELECT AVG(LENGTH(text)) as avg_len FROM message WHERE text IS NOT NULL AND text != ''
    `)
      .get() as { avg_len: number | null };

    // Extract emojis from messages
    const messages = db
      .prepare(`
      SELECT text FROM message WHERE text IS NOT NULL LIMIT 10000
    `)
      .all() as { text: string }[];

    const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu;
    const emojiCounts: Record<string, number> = {};

    for (const msg of messages) {
      const emojis = msg.text.match(emojiRegex) || [];
      for (const emoji of emojis) {
        emojiCounts[emoji] = (emojiCounts[emoji] || 0) + 1;
      }
    }

    const topEmojis = Object.entries(emojiCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5) as [string, number][];

    // Determine texting personality
    let personality = "The Balanced Texter";
    if (lateNight.count > 1000) personality = "The Night Owl";
    else if (earlyBird.count > 500) personality = "The Early Bird";
    else if (weekend.count > weekday.count * 0.5) personality = "The Weekend Warrior";
    else if (youStarted.count > theyStarted.count * 1.5) personality = "The Conversation Starter";
    else if (theyStarted.count > youStarted.count * 1.5) personality = "The Responder";

    db.close();

    return {
      top_contact_name: topContact?.contact ?? null,
      top_contact_messages: topContact?.count ?? 0,
      top_emojis: topEmojis,
      late_night_messages: lateNight.count,
      early_bird_messages: earlyBird.count,
      weekend_messages: weekend.count,
      weekday_messages: weekday.count,
      you_started_convos: youStarted.count,
      they_started_convos: theyStarted.count,
      avg_response_time_mins: null,
      longest_convo_messages: 0,
      longest_convo_contact: null,
      double_texts_sent: 0,
      total_photos_sent: photosSent.count,
      most_active_month: activeMonth?.month ?? null,
      most_active_month_count: activeMonth?.count ?? 0,
      texting_personality: personality,
      peak_hour: peakHour?.hour ?? 12,
      ghost_count: 0,
      avg_message_length: Math.round(avgLength.avg_len ?? 0),
    };
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface WordCount {
  word: string;
  count: number;
}

export async function getMostUsedWords(limit: number): Promise<WordCount[]> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const messages = db
      .prepare(`
      SELECT text FROM message 
      WHERE text IS NOT NULL AND text != '' AND is_from_me = 1
      LIMIT 50000
    `)
      .all() as { text: string }[];

    const stopWords = new Set([
      "the",
      "be",
      "to",
      "of",
      "and",
      "a",
      "in",
      "that",
      "have",
      "i",
      "it",
      "for",
      "not",
      "on",
      "with",
      "he",
      "as",
      "you",
      "do",
      "at",
      "this",
      "but",
      "his",
      "by",
      "from",
      "they",
      "we",
      "say",
      "her",
      "she",
      "or",
      "an",
      "will",
      "my",
      "one",
      "all",
      "would",
      "there",
      "their",
      "what",
      "so",
      "up",
      "out",
      "if",
      "about",
      "who",
      "get",
      "which",
      "go",
      "me",
      "when",
      "make",
      "can",
      "like",
      "time",
      "no",
      "just",
      "him",
      "know",
      "take",
      "is",
      "was",
      "are",
      "been",
      "has",
      "had",
      "did",
      "does",
      "im",
      "i'm",
      "its",
      "it's",
      "ur",
      "u",
      "ok",
      "yeah",
      "ya",
      "yea",
      "yes",
      "no",
      "lol",
      "dont",
      "don't",
      "cant",
      "can't",
      "wont",
      "won't",
      "thats",
      "that's",
    ]);

    const wordCounts: Record<string, number> = {};

    for (const msg of messages) {
      const words = msg.text
        .toLowerCase()
        .replace(/[^\w\s']/g, " ")
        .split(/\s+/)
        .filter((w) => w.length > 2 && !stopWords.has(w) && !/^\d+$/.test(w));

      for (const word of words) {
        wordCounts[word] = (wordCounts[word] || 0) + 1;
      }
    }

    db.close();

    return Object.entries(wordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([word, count]) => ({ word, count }));
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface AddressMatch {
  text: string;
  date: string;
  contact: string;
}

export async function getRecentAddresses(days: number): Promise<AddressMatch[]> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const cutoff = Date.now() / 1000 - days * 24 * 60 * 60 - 978307200;

    const messages = db
      .prepare(`
      SELECT 
        m.text,
        datetime(m.date/1000000000 + 978307200, 'unixepoch', 'localtime') as date,
        COALESCE(h.id, 'Unknown') as contact
      FROM message m
      LEFT JOIN handle h ON m.handle_id = h.ROWID
      WHERE m.text IS NOT NULL 
        AND m.date/1000000000 > ?
        AND (
          m.text LIKE '%street%' OR m.text LIKE '%ave%' OR m.text LIKE '%avenue%'
          OR m.text LIKE '%road%' OR m.text LIKE '%blvd%' OR m.text LIKE '%boulevard%'
          OR m.text LIKE '%drive%' OR m.text LIKE '%lane%' OR m.text LIKE '%way%'
          OR m.text LIKE '%court%' OR m.text LIKE '%place%'
          OR m.text GLOB '*[0-9][0-9][0-9]*[A-Za-z]*'
        )
      ORDER BY m.date DESC
      LIMIT 50
    `)
      .all(cutoff) as AddressMatch[];

    db.close();
    return messages;
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface SharedLink {
  url: string;
  text: string;
  date: string;
  contact: string;
}

export async function getSharedLinks(contact?: string): Promise<SharedLink[]> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    let query = `
      SELECT 
        m.text,
        datetime(m.date/1000000000 + 978307200, 'unixepoch', 'localtime') as date,
        COALESCE(h.id, 'Unknown') as contact
      FROM message m
      LEFT JOIN handle h ON m.handle_id = h.ROWID
      WHERE m.text IS NOT NULL 
        AND (m.text LIKE '%http://%' OR m.text LIKE '%https://%' OR m.text LIKE '%www.%')
    `;

    if (contact) {
      query += ` AND h.id LIKE ?`;
    }

    query += ` ORDER BY m.date DESC LIMIT 100`;

    const messages = contact
      ? (db.prepare(query).all(`%${contact}%`) as { text: string; date: string; contact: string }[])
      : (db.prepare(query).all() as { text: string; date: string; contact: string }[]);

    db.close();

    const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;

    return messages
      .map((m) => {
        const match = m.text.match(urlRegex);
        return {
          url: match?.[0] ?? "",
          text: m.text,
          date: m.date,
          contact: m.contact,
        };
      })
      .filter((l) => l.url);
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface Commitment {
  text: string;
  date: string;
  contact: string;
}

export async function getCommitments(): Promise<Commitment[]> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const messages = db
      .prepare(`
      SELECT 
        m.text,
        datetime(m.date/1000000000 + 978307200, 'unixepoch', 'localtime') as date,
        COALESCE(h.id, 'Unknown') as contact
      FROM message m
      LEFT JOIN handle h ON m.handle_id = h.ROWID
      WHERE m.text IS NOT NULL 
        AND m.is_from_me = 1
        AND (
          m.text LIKE '%i will%' OR m.text LIKE '%i''ll%'
          OR m.text LIKE '%i promise%' OR m.text LIKE '%i swear%'
          OR m.text LIKE '%let me%' OR m.text LIKE '%i''m going to%'
          OR m.text LIKE '%i am going to%' OR m.text LIKE '%gonna%'
          OR m.text LIKE '%remind me%' OR m.text LIKE '%don''t forget%'
        )
      ORDER BY m.date DESC
      LIMIT 100
    `)
      .all() as Commitment[];

    db.close();
    return messages;
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface PhotoSent {
  filename: string;
  date: string;
  contact: string;
  mime_type: string;
  is_from_me: boolean;
}

export async function getPhotosSent(contact?: string): Promise<PhotoSent[]> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    let query = `
      SELECT 
        a.filename,
        datetime(m.date/1000000000 + 978307200, 'unixepoch', 'localtime') as date,
        COALESCE(h.id, 'Unknown') as contact,
        a.mime_type,
        m.is_from_me
      FROM attachment a
      JOIN message_attachment_join maj ON a.ROWID = maj.attachment_id
      JOIN message m ON maj.message_id = m.ROWID
      LEFT JOIN handle h ON m.handle_id = h.ROWID
      WHERE a.mime_type LIKE 'image/%'
    `;

    if (contact) {
      query += ` AND h.id LIKE ?`;
    }

    query += ` ORDER BY m.date DESC LIMIT 200`;

    const photos = contact
      ? (db.prepare(query).all(`%${contact}%`) as { filename: string; date: string; contact: string; mime_type: string; is_from_me: number }[])
      : (db.prepare(query).all() as { filename: string; date: string; contact: string; mime_type: string; is_from_me: number }[]);

    db.close();
    return photos.map(p => ({
      ...p,
      is_from_me: p.is_from_me === 1
    }));
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface ContactMedia {
  sent: number;
  received: number;
  images: number;
  videos: number;
  audio: number;
  other: number;
}

export async function getContactMediaStats(contact: string): Promise<ContactMedia> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const stats = db
      .prepare(`
      SELECT
        SUM(CASE WHEN m.is_from_me = 1 THEN 1 ELSE 0 END) as sent,
        SUM(CASE WHEN m.is_from_me = 0 THEN 1 ELSE 0 END) as received,
        SUM(CASE WHEN a.mime_type LIKE 'image/%' THEN 1 ELSE 0 END) as images,
        SUM(CASE WHEN a.mime_type LIKE 'video/%' THEN 1 ELSE 0 END) as videos,
        SUM(CASE WHEN a.mime_type LIKE 'audio/%' THEN 1 ELSE 0 END) as audio,
        SUM(CASE WHEN a.mime_type NOT LIKE 'image/%' AND a.mime_type NOT LIKE 'video/%' AND a.mime_type NOT LIKE 'audio/%' THEN 1 ELSE 0 END) as other
      FROM attachment a
      JOIN message_attachment_join maj ON a.ROWID = maj.attachment_id
      JOIN message m ON maj.message_id = m.ROWID
      LEFT JOIN handle h ON m.handle_id = h.ROWID
      WHERE h.id LIKE ?
        AND a.filename IS NOT NULL
    `)
      .get(`%${contact}%`) as {
      sent: number;
      received: number;
      images: number;
      videos: number;
      audio: number;
      other: number;
    } | undefined;

    db.close();

    return {
      sent: stats?.sent || 0,
      received: stats?.received || 0,
      images: stats?.images || 0,
      videos: stats?.videos || 0,
      audio: stats?.audio || 0,
      other: stats?.other || 0,
    };
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface LastTextedResult {
  contact: string;
  date: string;
  text: string;
  days_ago: number;
}

export async function getLastTexted(contact: string): Promise<LastTextedResult | null> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const result = db
      .prepare(`
      SELECT 
        h.id as contact,
        datetime(m.date/1000000000 + 978307200, 'unixepoch', 'localtime') as date,
        m.text,
        CAST((julianday('now') - julianday(datetime(m.date/1000000000 + 978307200, 'unixepoch', 'localtime'))) AS INTEGER) as days_ago
      FROM message m
      JOIN handle h ON m.handle_id = h.ROWID
      WHERE h.id LIKE ?
      ORDER BY m.date DESC
      LIMIT 1
    `)
      .get(`%${contact}%`) as LastTextedResult | undefined;

    db.close();
    return result ?? null;
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface TopicDiscussion {
  text: string;
  date: string;
  contact: string;
  is_from_me: boolean;
}

export async function getTopicDiscussions(topic: string): Promise<TopicDiscussion[]> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const messages = db
      .prepare(`
      SELECT 
        m.text,
        datetime(m.date/1000000000 + 978307200, 'unixepoch', 'localtime') as date,
        COALESCE(h.id, 'Unknown') as contact,
        m.is_from_me
      FROM message m
      LEFT JOIN handle h ON m.handle_id = h.ROWID
      WHERE m.text LIKE ?
      ORDER BY m.date DESC
      LIMIT 100
    `)
      .all(`%${topic}%`) as TopicDiscussion[];

    db.close();
    return messages;
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface RestaurantRec {
  text: string;
  date: string;
  contact: string;
}

export async function getRestaurantRecommendations(): Promise<RestaurantRec[]> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const messages = db
      .prepare(`
      SELECT 
        m.text,
        datetime(m.date/1000000000 + 978307200, 'unixepoch', 'localtime') as date,
        COALESCE(h.id, 'Unknown') as contact
      FROM message m
      LEFT JOIN handle h ON m.handle_id = h.ROWID
      WHERE m.text IS NOT NULL 
        AND m.is_from_me = 0
        AND (
          m.text LIKE '%restaurant%' OR m.text LIKE '%try this place%'
          OR m.text LIKE '%good food%' OR m.text LIKE '%best %'
          OR m.text LIKE '%you should try%' OR m.text LIKE '%recommend%'
          OR m.text LIKE '%amazing food%' OR m.text LIKE '%great spot%'
          OR m.text LIKE '%check out%' OR m.text LIKE '%have you been to%'
          OR m.text LIKE '%cafe%' OR m.text LIKE '%bistro%'
          OR m.text LIKE '%diner%' OR m.text LIKE '%eatery%'
        )
      ORDER BY m.date DESC
      LIMIT 50
    `)
      .all() as RestaurantRec[];

    db.close();
    return messages;
  } catch (e) {
    db.close();
    throw e;
  }
}

// Enhanced attachment and link types
export interface Attachment {
  id: number;
  filename: string;
  filepath: string;
  mimeType: string;
  size: number;
  date: string;
  contact: string;
  isFromMe: boolean;
}

export async function getAttachments(limit = 100, offset = 0): Promise<Attachment[]> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const attachments = db
      .prepare(
        `
      SELECT 
        a.ROWID as id,
        a.filename,
        a.mime_type as mimeType,
        a.total_bytes as size,
        datetime(m.date/1000000000 + 978307200, 'unixepoch', 'localtime') as date,
        COALESCE(h.id, 'Unknown') as contact,
        m.is_from_me as isFromMe
      FROM attachment a
      JOIN message_attachment_join maj ON a.ROWID = maj.attachment_id
      JOIN message m ON maj.message_id = m.ROWID
      LEFT JOIN handle h ON m.handle_id = h.ROWID
      WHERE a.filename IS NOT NULL
      ORDER BY m.date DESC
      LIMIT ? OFFSET ?
    `
      )
      .all(limit, offset) as {
      id: number;
      filename: string;
      mimeType: string;
      size: number;
      date: string;
      contact: string;
      isFromMe: number;
    }[];

    db.close();

    return attachments.map((a) => ({
      id: a.id,
      filename: a.filename ? a.filename.split("/").pop() || a.filename : "Unknown",
      filepath: a.filename || "",
      mimeType: a.mimeType || "application/octet-stream",
      size: a.size || 0,
      date: a.date,
      contact: a.contact,
      isFromMe: a.isFromMe === 1,
    }));
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface AttachmentStats {
  totalCount: number;
  imageCount: number;
  videoCount: number;
  audioCount: number;
  documentCount: number;
  otherCount: number;
  totalSize: number;
}

export async function getAttachmentStats(): Promise<AttachmentStats> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const stats = db
      .prepare(
        `
      SELECT
        COUNT(*) as totalCount,
        SUM(CASE WHEN mime_type LIKE 'image/%' THEN 1 ELSE 0 END) as imageCount,
        SUM(CASE WHEN mime_type LIKE 'video/%' THEN 1 ELSE 0 END) as videoCount,
        SUM(CASE WHEN mime_type LIKE 'audio/%' THEN 1 ELSE 0 END) as audioCount,
        SUM(CASE WHEN mime_type LIKE 'application/pdf' OR mime_type LIKE 'application/msword%' OR mime_type LIKE 'application/vnd%' THEN 1 ELSE 0 END) as documentCount,
        SUM(total_bytes) as totalSize
      FROM attachment
      WHERE filename IS NOT NULL
    `
      )
      .get() as {
      totalCount: number;
      imageCount: number;
      videoCount: number;
      audioCount: number;
      documentCount: number;
      totalSize: number;
    };

    db.close();

    return {
      totalCount: stats.totalCount || 0,
      imageCount: stats.imageCount || 0,
      videoCount: stats.videoCount || 0,
      audioCount: stats.audioCount || 0,
      documentCount: stats.documentCount || 0,
      otherCount:
        (stats.totalCount || 0) -
        (stats.imageCount || 0) -
        (stats.videoCount || 0) -
        (stats.audioCount || 0) -
        (stats.documentCount || 0),
      totalSize: stats.totalSize || 0,
    };
  } catch (e) {
    db.close();
    throw e;
  }
}

export interface LinkWithMeta {
  id: number;
  url: string;
  domain: string;
  messageText: string;
  date: string;
  contact: string;
  isFromMe: boolean;
}

export async function getLinksWithMeta(limit = 100): Promise<LinkWithMeta[]> {
  const db = getDb();
  if (!db) throw new Error("Cannot access database");

  try {
    const messages = db
      .prepare(
        `
      SELECT 
        m.ROWID as id,
        m.text,
        datetime(m.date/1000000000 + 978307200, 'unixepoch', 'localtime') as date,
        COALESCE(h.id, 'Unknown') as contact,
        m.is_from_me as isFromMe
      FROM message m
      LEFT JOIN handle h ON m.handle_id = h.ROWID
      WHERE m.text IS NOT NULL 
        AND (m.text LIKE '%http://%' OR m.text LIKE '%https://%')
      ORDER BY m.date DESC
      LIMIT ?
    `
      )
      .all(limit) as {
      id: number;
      text: string;
      date: string;
      contact: string;
      isFromMe: number;
    }[];

    db.close();

    const urlRegex = /(https?:\/\/[^\s<>"{}|\\^`[\]]+)/gi;

    const links: LinkWithMeta[] = [];
    for (const m of messages) {
      const matches = m.text.match(urlRegex);
      if (matches) {
        for (const url of matches) {
          try {
            const urlObj = new URL(url);
            links.push({
              id: m.id,
              url: url,
              domain: urlObj.hostname.replace(/^www\./, ""),
              messageText: m.text,
              date: m.date,
              contact: m.contact,
              isFromMe: m.isFromMe === 1,
            });
          } catch {
            // Invalid URL, skip
          }
        }
      }
    }

    return links;
  } catch (e) {
    db.close();
    throw e;
  }
}

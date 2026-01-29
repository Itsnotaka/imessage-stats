// Default blocklist for known bots and spam numbers
export const DEFAULT_BLOCKLIST: string[] = [
  "+16507501551", // iMessage LLM bot
  "+14154231966", // Common spam
];

// Normalize phone numbers for comparison
export function normalizePhone(phone: string): string {
  // Remove all non-digit characters except +
  const cleaned = phone.replace(/[^\d+]/g, "");
  // If it starts with 1 and is 11 digits, add +
  if (cleaned.length === 11 && cleaned.startsWith("1")) {
    return "+" + cleaned;
  }
  // If it's 10 digits, assume US and add +1
  if (cleaned.length === 10) {
    return "+1" + cleaned;
  }
  return cleaned;
}

// Check if a contact should be filtered
export function isBlocked(contact: string, blocklist: string[]): boolean {
  const normalized = normalizePhone(contact);
  return blocklist.some((blocked) => {
    const normalizedBlocked = normalizePhone(blocked);
    return normalized === normalizedBlocked || contact === blocked;
  });
}

// Filter contacts list
export function filterBlockedContacts<T extends { contact: string }>(
  contacts: T[],
  blocklist: string[]
): T[] {
  return contacts.filter((c) => !isBlocked(c.contact, blocklist));
}

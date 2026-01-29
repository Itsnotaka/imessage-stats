import { useQuery } from "@tanstack/react-query";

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

export interface MonthlyStats {
  month: string;
  count: number;
}

export interface HourlyStats {
  hour: number;
  count: number;
}

export interface DayOfWeekStats {
  day: number;
  count: number;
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

export interface PermissionStatus {
  has_full_disk_access: boolean;
  chat_db_exists: boolean;
}

export interface WordCount {
  word: string;
  count: number;
}

export interface AddressMatch {
  text: string;
  date: string;
  contact: string;
}

export interface SharedLink {
  url: string;
  text: string;
  date: string;
  contact: string;
}

export interface Commitment {
  text: string;
  date: string;
  contact: string;
}

export interface PhotoSent {
  filename: string;
  date: string;
  contact: string;
  mime_type: string;
}

export interface LastTextedResult {
  contact: string;
  date: string;
  text: string;
  days_ago: number;
}

export interface TopicDiscussion {
  text: string;
  date: string;
  contact: string;
  is_from_me: boolean;
}

export interface RestaurantRec {
  text: string;
  date: string;
  contact: string;
}

export interface StatsData {
  stats: MessageStats;
  contacts: ContactStats[];
  monthly: MonthlyStats[];
  hourly: HourlyStats[];
  dayOfWeek: DayOfWeekStats[];
  wrapped: WrappedStats;
}

async function fetchPermissions(): Promise<PermissionStatus> {
  return window.electron.checkPermissions();
}

async function fetchAllStats(): Promise<StatsData> {
  const [stats, contacts, monthly, hourly, dayOfWeek, wrapped] = await Promise.all([
    window.electron.getStats(),
    window.electron.getTopContacts(10),
    window.electron.getMonthlyStats(),
    window.electron.getHourlyStats(),
    window.electron.getDayOfWeekStats(),
    window.electron.getWrappedStats(),
  ]);
  return { stats, contacts, monthly, hourly, dayOfWeek, wrapped };
}

export function usePermissions() {
  return useQuery({
    queryKey: ["permissions"],
    queryFn: fetchPermissions,
  });
}

export function useStats(enabled: boolean) {
  return useQuery({
    queryKey: ["stats"],
    queryFn: fetchAllStats,
    enabled,
  });
}

export function useMostUsedWords(enabled: boolean, limit = 50) {
  return useQuery({
    queryKey: ["most-used-words", limit],
    queryFn: () => window.electron.getMostUsedWords(limit),
    enabled,
  });
}

export function useRecentAddresses(enabled: boolean, days = 30) {
  return useQuery({
    queryKey: ["recent-addresses", days],
    queryFn: () => window.electron.getRecentAddresses(days),
    enabled,
  });
}

export function useSharedLinks(contact?: string) {
  return useQuery({
    queryKey: ["shared-links", contact],
    queryFn: () => window.electron.getSharedLinks(contact),
    enabled: !!contact,
  });
}

export function useCommitments(enabled: boolean) {
  return useQuery({
    queryKey: ["commitments"],
    queryFn: () => window.electron.getCommitments(),
    enabled,
  });
}

export function usePhotosSent(contact?: string) {
  return useQuery({
    queryKey: ["photos-sent", contact],
    queryFn: () => window.electron.getPhotosSent(contact),
    enabled: !!contact,
  });
}

export function useLastTexted(contact: string, enabled: boolean) {
  return useQuery({
    queryKey: ["last-texted", contact],
    queryFn: () => window.electron.getLastTexted(contact),
    enabled: enabled && !!contact,
  });
}

export function useTopicDiscussions(topic: string, enabled: boolean) {
  return useQuery({
    queryKey: ["topic-discussions", topic],
    queryFn: () => window.electron.getTopicDiscussions(topic),
    enabled: enabled && !!topic,
  });
}

export function useRestaurantRecommendations(enabled: boolean) {
  return useQuery({
    queryKey: ["restaurant-recommendations"],
    queryFn: () => window.electron.getRestaurantRecommendations(),
    enabled,
  });
}

export async function openSystemPreferences() {
  await window.electron.openSystemPreferences();
}

// Resolved contacts with names and photos
export interface ResolvedContact {
  contact: string;
  displayName: string;
  photoData: string | null;
  total: number;
  sent: number;
  received: number;
  firstMessageDate: string | null;
  lastMessageDate: string | null;
}

export function useTopContactsResolved(enabled: boolean, limit = 100) {
  return useQuery({
    queryKey: ["top-contacts-resolved", limit],
    queryFn: () => window.electron.getTopContactsResolved(limit),
    enabled,
  });
}

// Attachments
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

export interface AttachmentStats {
  totalCount: number;
  imageCount: number;
  videoCount: number;
  audioCount: number;
  documentCount: number;
  otherCount: number;
  totalSize: number;
}

export function useAttachments(enabled: boolean, limit = 100, offset = 0) {
  return useQuery({
    queryKey: ["attachments", limit, offset],
    queryFn: () => window.electron.getAttachments(limit, offset),
    enabled,
  });
}

export function useAttachmentStats(enabled: boolean) {
  return useQuery({
    queryKey: ["attachment-stats"],
    queryFn: () => window.electron.getAttachmentStats(),
    enabled,
  });
}

// Links
export interface LinkWithMeta {
  id: number;
  url: string;
  domain: string;
  messageText: string;
  date: string;
  contact: string;
  isFromMe: boolean;
}

export function useLinksWithMeta(enabled: boolean, limit = 100) {
  return useQuery({
    queryKey: ["links-with-meta", limit],
    queryFn: () => window.electron.getLinksWithMeta(limit),
    enabled,
  });
}

// Contact media stats
export interface ContactMedia {
  sent: number;
  received: number;
  images: number;
  videos: number;
  audio: number;
  other: number;
}

export function useContactMediaStats(contact: string, enabled: boolean) {
  return useQuery({
    queryKey: ["contact-media-stats", contact],
    queryFn: () => window.electron.getContactMediaStats(contact),
    enabled: enabled && !!contact,
  });
}

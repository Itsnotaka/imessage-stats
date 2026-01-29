import { MessageSquare, Users, Send, ArrowDownToLine, Image, Clock } from "lucide-react";
import { StatCard } from "src/components/dashboard/StatCard";
import { ContactRow } from "src/components/dashboard/ContactRow";
import { ActivityChart } from "src/components/dashboard/ActivityChart";
import { EmojiList } from "src/components/dashboard/EmojiList";
import { Card, CardContent, CardHeader, CardTitle } from "src/components/ui/card";
import { ScrollArea } from "src/components/ui/scroll-area";
import type { MessageStats, HourlyStats, WrappedStats } from "electron/main/imessage-db";

interface ResolvedContact {
  contact: string;
  displayName: string;
  photoData: string | null;
  total: number;
  sent: number;
  received: number;
  firstMessageDate: string | null;
  lastMessageDate: string | null;
}

interface OverviewViewProps {
  stats: MessageStats;
  wrapped: WrappedStats;
  hourly: HourlyStats[];
  topContacts: ResolvedContact[];
  onSelectContact: (contact: string) => void;
}

export function OverviewView({
  stats,
  wrapped,
  hourly,
  topContacts,
  onSelectContact,
}: OverviewViewProps) {
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Overview</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Your messaging statistics at a glance
          </p>
        </div>

        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Messages"
            value={stats.total_messages}
            icon={MessageSquare}
            subtitle={`${stats.avg_messages_per_day} per day average`}
          />
          <StatCard
            title="Contacts"
            value={stats.total_contacts}
            icon={Users}
            subtitle={`${stats.total_group_chats} group chats`}
          />
          <StatCard title="Sent" value={stats.sent_messages} icon={Send} />
          <StatCard title="Received" value={stats.received_messages} icon={ArrowDownToLine} />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-base font-medium">Message Activity</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <ActivityChart data={hourly} peakHour={wrapped.peak_hour} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-base font-medium">Top Emojis</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <EmojiList emojis={wrapped.top_emojis} />
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-base font-medium">Top Contacts</CardTitle>
            </CardHeader>
            <CardContent className="p-2">
              <div className="space-y-0.5">
                {topContacts.slice(0, 8).map((contact, i) => (
                  <ContactRow
                    key={contact.contact}
                    displayName={contact.displayName}
                    contact={contact.contact}
                    photoData={contact.photoData}
                    total={contact.total}
                    sent={contact.sent}
                    received={contact.received}
                    lastMessageDate={contact.lastMessageDate}
                    rank={i + 1}
                    onClick={() => onSelectContact(contact.contact)}
                  />
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-base font-medium">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              <div className="flex items-center justify-between py-2 border-b border-border">
                <div className="flex items-center gap-2">
                  <Image className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Photos Shared</span>
                </div>
                <span className="font-medium tabular-nums">
                  {wrapped.total_photos_sent.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Busiest Day</span>
                </div>
                <span className="font-medium">{DAYS[stats.busiest_day_of_week]}</span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm">Late Night Messages</span>
                <span className="font-medium tabular-nums">
                  {wrapped.late_night_messages.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-border">
                <span className="text-sm">Weekend Messages</span>
                <span className="font-medium tabular-nums">
                  {wrapped.weekend_messages.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-sm">Avg Message Length</span>
                <span className="font-medium tabular-nums">{wrapped.avg_message_length} chars</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </ScrollArea>
  );
}

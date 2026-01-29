import { Card, CardContent, CardHeader, CardTitle } from "src/components/ui/card";
import { ScrollArea } from "src/components/ui/scroll-area";
import { ActivityChart } from "src/components/dashboard/ActivityChart";
import { EmojiList } from "src/components/dashboard/EmojiList";
import type {
  HourlyStats,
  DayOfWeekStats,
  MonthlyStats,
  WrappedStats,
} from "electron/main/imessage-db";
import type { WordCount } from "electron/main/imessage-db";

interface AnalyticsViewProps {
  hourly: HourlyStats[];
  dayOfWeek: DayOfWeekStats[];
  monthly: MonthlyStats[];
  wrapped: WrappedStats;
  words: WordCount[];
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function AnalyticsView({ hourly, dayOfWeek, monthly, wrapped, words }: AnalyticsViewProps) {
  const maxDayCount = Math.max(...dayOfWeek.map((d) => d.count), 1);
  const maxMonthCount = Math.max(...monthly.map((m) => m.count), 1);

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Deep dive into your messaging patterns
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-base font-medium">Hourly Activity</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <ActivityChart data={hourly} peakHour={wrapped.peak_hour} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-base font-medium">Day of Week</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-3">
                {dayOfWeek.map(({ day, count }) => (
                  <div key={day} className="flex items-center gap-3">
                    <span className="w-10 text-sm text-muted-foreground">{DAYS[day]}</span>
                    <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${(count / maxDayCount) * 100}%` }}
                      />
                    </div>
                    <span className="w-16 text-right text-sm tabular-nums text-muted-foreground">
                      {count.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="border-b pb-4">
            <CardTitle className="text-base font-medium">Monthly Trends</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="flex items-end justify-between gap-2 h-32">
              {monthly.map(({ month, count }) => {
                const height = (count / maxMonthCount) * 100;
                const [year, monthNum] = month.split("-");
                const label = MONTHS_SHORT[parseInt(monthNum) - 1];

                return (
                  <div key={month} className="flex-1 flex flex-col items-center gap-2">
                    <div
                      className="w-full rounded-t bg-primary/80 hover:bg-primary transition-colors"
                      style={{ height: `${Math.max(height, 4)}%` }}
                      title={`${month}: ${count.toLocaleString()} messages`}
                    />
                    <span className="text-xs text-muted-foreground">{label}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-base font-medium">Top Emojis</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <EmojiList emojis={wrapped.top_emojis} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-base font-medium">Most Used Words</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              {words.length === 0 ? (
                <p className="text-sm text-muted-foreground">No word data available</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {words.slice(0, 20).map(({ word, count }, i) => {
                    const maxCount = words[0].count;
                    const opacity = 0.4 + (count / maxCount) * 0.6;
                    const size = 0.75 + (count / maxCount) * 0.5;

                    return (
                      <span
                        key={word}
                        className="px-2 py-1 rounded bg-muted text-foreground"
                        style={{
                          opacity,
                          fontSize: `${size}rem`,
                        }}
                        title={`${count.toLocaleString()} uses`}
                      >
                        {word}
                      </span>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="border-b pb-4">
            <CardTitle className="text-base font-medium">Messaging Personality</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground">Your Type</p>
                <p className="text-lg font-medium mt-1">{wrapped.texting_personality}</p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground">Late Night</p>
                <p className="text-lg font-medium mt-1 tabular-nums">
                  {wrapped.late_night_messages.toLocaleString()}
                </p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground">Early Bird</p>
                <p className="text-lg font-medium mt-1 tabular-nums">
                  {wrapped.early_bird_messages.toLocaleString()}
                </p>
              </div>
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground">Weekend vs Weekday</p>
                <p className="text-lg font-medium mt-1 tabular-nums">
                  {wrapped.weekend_messages.toLocaleString()} /{" "}
                  {wrapped.weekday_messages.toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </ScrollArea>
  );
}

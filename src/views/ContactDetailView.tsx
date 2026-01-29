import { ArrowLeft, Send, ArrowDownToLine, Link2, Image, Video, Music, FileText } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { StatCard } from "@/components/dashboard/StatCard";
import { useSharedLinks, usePhotosSent, useContactMediaStats } from "@/lib/queries";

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

interface ContactDetailViewProps {
  contact: ResolvedContact;
  onBack: () => void;
}

export function ContactDetailView({ contact, onBack }: ContactDetailViewProps) {
  const { data: sharedLinks } = useSharedLinks(contact.contact);
  const { data: photosSent } = usePhotosSent(contact.contact);
  const { data: mediaStats } = useContactMediaStats(contact.contact, true);

  const initials = contact.displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "N/A";
    return new Date(dateStr).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const sentPercentage = Math.round((contact.sent / contact.total) * 100);
  const receivedPercentage = 100 - sentPercentage;

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-2 -ml-2 mb-3">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>

        <div className="flex items-center gap-4">
          <Avatar size="lg" className="h-16 w-16">
            {contact.photoData && <AvatarImage src={contact.photoData} alt={contact.displayName} />}
            <AvatarFallback className="text-xl">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <h1 className="text-2xl font-semibold">{contact.displayName}</h1>
            <p className="text-sm text-muted-foreground">{contact.contact}</p>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-6 space-y-6">
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <StatCard title="Total Messages" value={contact.total} />
            <StatCard title="Sent" value={contact.sent} icon={Send} />
            <StatCard title="Received" value={contact.received} icon={ArrowDownToLine} />
            <StatCard
              title="Balance"
              value={`${sentPercentage}% / ${receivedPercentage}%`}
              subtitle={sentPercentage > 50 ? "You message more" : "They message more"}
            />
          </div>

          <Card>
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-base font-medium">Conversation Timeline</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-sm text-muted-foreground">First Message</span>
                  <span className="text-sm font-medium">
                    {formatDate(contact.firstMessageDate)}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-border">
                  <span className="text-sm text-muted-foreground">Last Message</span>
                  <span className="text-sm font-medium">{formatDate(contact.lastMessageDate)}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-muted-foreground">Message Balance</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 h-2 rounded-full bg-muted overflow-hidden flex">
                      <div className="h-full bg-primary" style={{ width: `${sentPercentage}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="border-b pb-4">
                <div className="flex items-center gap-2">
                  <Link2 className="h-4 w-4 text-muted-foreground" />
                  <CardTitle className="text-base font-medium">Shared Links</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                {!sharedLinks || sharedLinks.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No shared links found</p>
                ) : (
                  <div className="space-y-3">
                    {sharedLinks.slice(0, 5).map((link, i) => (
                      <div key={i} className="space-y-1">
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary hover:underline truncate block"
                        >
                          {link.url}
                        </a>
                        <p className="text-xs text-muted-foreground">
                          {new Date(link.date).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="border-b pb-4">
                <div className="flex items-center gap-2">
                  <Image className="h-4 w-4 text-muted-foreground" />
                  <CardTitle className="text-base font-medium">Media Shared</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                {!mediaStats || (mediaStats.sent === 0 && mediaStats.received === 0) ? (
                  <p className="text-sm text-muted-foreground">No media shared</p>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">You sent</span>
                      <span className="text-lg font-semibold tabular-nums">{mediaStats.sent}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">They sent</span>
                      <span className="text-lg font-semibold tabular-nums">{mediaStats.received}</span>
                    </div>
                    <div className="border-t border-border pt-4 grid grid-cols-2 gap-3">
                      <div className="flex items-center gap-2">
                        <Image className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-sm">{mediaStats.images} images</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Video className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-sm">{mediaStats.videos} videos</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Music className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-sm">{mediaStats.audio} audio</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-sm">{mediaStats.other} other</span>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}

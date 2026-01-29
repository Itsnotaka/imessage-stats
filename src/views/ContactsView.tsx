import { useState, useMemo } from "react";
import { Search } from "lucide-react";
import { Input } from "src/components/ui/input";
import { ContactRow } from "src/components/dashboard/ContactRow";
import { ScrollArea } from "src/components/ui/scroll-area";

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

interface ContactsViewProps {
  contacts: ResolvedContact[];
  selectedContact: string | null;
  onSelectContact: (contact: string) => void;
}

export function ContactsView({ contacts, selectedContact, onSelectContact }: ContactsViewProps) {
  const [search, setSearch] = useState("");

  const filteredContacts = useMemo(() => {
    if (!search.trim()) return contacts;
    const query = search.toLowerCase();
    return contacts.filter(
      (c) => c.displayName.toLowerCase().includes(query) || c.contact.toLowerCase().includes(query),
    );
  }, [contacts, search]);

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border space-y-4">
        <div>
          <h1 className="text-2xl font-semibold">Contacts</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {contacts.length} contacts with message history
          </p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search contacts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-2 space-y-0.5">
          {filteredContacts.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              {search ? "No contacts match your search" : "No contacts found"}
            </div>
          ) : (
            filteredContacts.map((contact, i) => (
              <ContactRow
                key={contact.contact}
                displayName={contact.displayName}
                contact={contact.contact}
                photoData={contact.photoData}
                total={contact.total}
                sent={contact.sent}
                received={contact.received}
                lastMessageDate={contact.lastMessageDate}
                rank={!search ? i + 1 : undefined}
                isSelected={selectedContact === contact.contact}
                onClick={() => onSelectContact(contact.contact)}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

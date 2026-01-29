import { useState, useMemo, useEffect, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { LayoutDashboard, Users, BarChart3, Settings, Download, Trophy } from 'lucide-react'
import { toast } from 'sonner'
import { Tabs, TabsList, TabsTrigger, TabsContent } from './components/ui/tabs'
import { OverviewView } from './views/OverviewView'
import { ContactsView } from './views/ContactsView'
import { ContactDetailView } from './views/ContactDetailView'
import { AnalyticsView } from './views/AnalyticsView'
import { SettingsView } from './views/SettingsView'
import { AchievementsView } from './views/AchievementsView'
import {
  usePermissions,
  useStats,
  useTopContactsResolved,
  useMostUsedWords,
  openSystemPreferences,
  type ResolvedContact
} from './lib/queries'

type TabValue = 'overview' | 'contacts' | 'analytics' | 'achievements' | 'settings'

export default function App() {
  const [activeTab, setActiveTab] = useState<TabValue>('overview')
  const [selectedContact, setSelectedContact] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const { data: permissions, isLoading: permLoading } = usePermissions()
  const canFetchStats = permissions?.has_full_disk_access && permissions?.chat_db_exists

  const { data: statsData, isLoading: statsLoading } = useStats(!!canFetchStats)
  const { data: resolvedContacts, isLoading: contactsLoading } = useTopContactsResolved(!!canFetchStats)
  const { data: words } = useMostUsedWords(!!canFetchStats, 30)

  const selectedContactData = useMemo(() => {
    if (!selectedContact || !resolvedContacts) return null
    return resolvedContacts.find((c: ResolvedContact) => c.contact === selectedContact) || null
  }, [selectedContact, resolvedContacts])

  // Update notification toast
  const updateToastId = useRef<string | number | null>(null)
  
  useEffect(() => {
    const unsubscribe = window.electron.updater.onStatus((status: unknown) => {
      const updateStatus = status as { status: string; info?: { version: string } }
      
      if (updateStatus.status === 'available' && updateStatus.info?.version) {
        // Dismiss any existing update toast
        if (updateToastId.current) {
          toast.dismiss(updateToastId.current)
        }
        
        // Show persistent update toast
        updateToastId.current = toast(
          `Update v${updateStatus.info.version} available`,
          {
            description: 'A new version is ready to download',
            duration: Infinity,
            icon: <Download className="h-4 w-4" />,
            action: {
              label: 'View',
              onClick: () => setActiveTab('settings'),
            },
          }
        )
      } else if (updateStatus.status === 'downloaded') {
        if (updateToastId.current) {
          toast.dismiss(updateToastId.current)
        }
        
        updateToastId.current = toast.success(
          'Update ready to install',
          {
            description: 'Restart to apply the update',
            duration: Infinity,
            action: {
              label: 'Install',
              onClick: () => window.electron.updater.install(),
            },
          }
        )
      } else if (updateStatus.status === 'not-available') {
        if (updateToastId.current) {
          toast.dismiss(updateToastId.current)
          updateToastId.current = null
        }
      }
    })

    // Check for updates on mount (only in production)
    window.electron.updater.check().catch(() => {
      // Silently fail if no updates directory exists
    })

    return unsubscribe
  }, [])

  const handleSelectContact = (contact: string) => {
    setSelectedContact(contact)
    setActiveTab('contacts')
  }

  const handleBackFromContact = () => {
    setSelectedContact(null)
  }

  // Loading state
  if (permLoading || (canFetchStats && (statsLoading || contactsLoading))) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background">
        <div className="drag-region fixed inset-x-0 top-0 h-8" />
        <div className="text-center space-y-4">
          <div className="w-10 h-10 mx-auto border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading your messages...</p>
        </div>
      </div>
    )
  }

  // No database found
  if (permissions && !permissions.chat_db_exists) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background p-6">
        <div className="drag-region fixed inset-x-0 top-0 h-8" />
        <div className="text-center space-y-4 max-w-md">
          <div className="w-12 h-12 mx-auto rounded-full bg-muted flex items-center justify-center">
            <Users className="w-6 h-6 text-muted-foreground" />
          </div>
          <h1 className="text-xl font-semibold">No Messages Found</h1>
          <p className="text-sm text-muted-foreground">
            iMessage database not found. Make sure iMessage is configured on this Mac.
          </p>
          <button
            onClick={() => queryClient.invalidateQueries({ queryKey: ['permissions'] })}
            className="px-4 py-2 text-sm bg-muted hover:bg-muted/80 rounded-md transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  // Permission required
  if (permissions && !permissions.has_full_disk_access) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background p-6">
        <div className="drag-region fixed inset-x-0 top-0 h-8" />
        <div className="text-center space-y-6 max-w-md">
          <div className="w-12 h-12 mx-auto rounded-full bg-muted flex items-center justify-center">
            <Settings className="w-6 h-6 text-muted-foreground" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-semibold">Permission Required</h1>
            <p className="text-sm text-muted-foreground">
              Full Disk Access is needed to read your message history.
            </p>
          </div>
          <div className="flex justify-center gap-3">
            <button
              onClick={openSystemPreferences}
              className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
            >
              Open Settings
            </button>
            <button
              onClick={() => queryClient.invalidateQueries({ queryKey: ['permissions'] })}
              className="px-4 py-2 text-sm bg-muted hover:bg-muted/80 rounded-md transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!statsData || !resolvedContacts) return null

  const { stats, hourly, dayOfWeek, monthly, wrapped } = statsData

  return (
    <div className="min-h-dvh flex flex-col bg-background">
      <div className="drag-region fixed inset-x-0 top-0 h-8 z-50" />
      
      <Tabs
        value={activeTab}
        onValueChange={(v) => {
          setActiveTab(v as TabValue)
          if (v !== 'contacts') setSelectedContact(null)
        }}
        className="flex-1 flex flex-col"
      >
        <header className="border-b border-border bg-background/80 backdrop-blur-sm sticky top-0 z-40 pt-8">
          <div className="px-4">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="overview" className="gap-2">
                <LayoutDashboard className="h-4 w-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="contacts" className="gap-2">
                <Users className="h-4 w-4" />
                Contacts
              </TabsTrigger>
              <TabsTrigger value="analytics" className="gap-2">
                <BarChart3 className="h-4 w-4" />
                Analytics
              </TabsTrigger>
              <TabsTrigger value="achievements" className="gap-2">
                <Trophy className="h-4 w-4" />
                Achievements
              </TabsTrigger>
              <TabsTrigger value="settings" className="gap-2">
                <Settings className="h-4 w-4" />
                Settings
              </TabsTrigger>
            </TabsList>
          </div>
        </header>

        <main className="flex-1 overflow-hidden">
          <TabsContent value="overview" className="h-full">
            <OverviewView
              stats={stats}
              wrapped={wrapped}
              hourly={hourly}
              topContacts={resolvedContacts}
              onSelectContact={handleSelectContact}
            />
          </TabsContent>

          <TabsContent value="contacts" className="h-full">
            {selectedContactData ? (
              <ContactDetailView
                contact={selectedContactData}
                onBack={handleBackFromContact}
              />
            ) : (
              <ContactsView
                contacts={resolvedContacts}
                selectedContact={selectedContact}
                onSelectContact={setSelectedContact}
              />
            )}
          </TabsContent>

          <TabsContent value="analytics" className="h-full">
            <AnalyticsView
              hourly={hourly}
              dayOfWeek={dayOfWeek}
              monthly={monthly}
              wrapped={wrapped}
              words={words || []}
            />
          </TabsContent>

          <TabsContent value="achievements" className="h-full">
            <AchievementsView stats={stats} wrapped={wrapped} />
          </TabsContent>

          <TabsContent value="settings" className="h-full">
            <SettingsView />
          </TabsContent>
        </main>
      </Tabs>
    </div>
  )
}

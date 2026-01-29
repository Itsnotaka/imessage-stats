import { createContext, useContext, useReducer, useCallback, useEffect, type ReactNode } from 'react'
import type { MessageStats, HourlyStats, DayOfWeekStats, MonthlyStats, WrappedStats, WordCount } from '@/lib/queries'

export interface ResolvedContact {
  contact: string
  displayName: string
  photoData: string | null
  total: number
  sent: number
  received: number
  firstMessageDate: string | null
  lastMessageDate: string | null
}

type TabValue = 'overview' | 'contacts' | 'analytics' | 'settings'

interface AppState {
  activeTab: TabValue
  selectedContact: string | null
  isLoading: boolean
  hasPermission: boolean | null
  hasChatDb: boolean | null
  stats: MessageStats | null
  wrapped: WrappedStats | null
  hourly: HourlyStats[]
  dayOfWeek: DayOfWeekStats[]
  monthly: MonthlyStats[]
  contacts: ResolvedContact[]
  words: WordCount[]
}

type AppAction =
  | { type: 'SET_TAB'; tab: TabValue }
  | { type: 'SELECT_CONTACT'; contact: string | null }
  | { type: 'SET_LOADING'; loading: boolean }
  | { type: 'SET_PERMISSIONS'; hasPermission: boolean; hasChatDb: boolean }
  | { type: 'SET_STATS'; stats: MessageStats }
  | { type: 'SET_WRAPPED'; wrapped: WrappedStats }
  | { type: 'SET_HOURLY'; hourly: HourlyStats[] }
  | { type: 'SET_DAY_OF_WEEK'; dayOfWeek: DayOfWeekStats[] }
  | { type: 'SET_MONTHLY'; monthly: MonthlyStats[] }
  | { type: 'SET_CONTACTS'; contacts: ResolvedContact[] }
  | { type: 'SET_WORDS'; words: WordCount[] }
  | { type: 'SET_ALL_DATA'; payload: Partial<AppState> }

const initialState: AppState = {
  activeTab: 'overview',
  selectedContact: null,
  isLoading: true,
  hasPermission: null,
  hasChatDb: null,
  stats: null,
  wrapped: null,
  hourly: [],
  dayOfWeek: [],
  monthly: [],
  contacts: [],
  words: []
}

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_TAB':
      return { 
        ...state, 
        activeTab: action.tab,
        selectedContact: action.tab !== 'contacts' ? null : state.selectedContact
      }
    case 'SELECT_CONTACT':
      return { ...state, selectedContact: action.contact }
    case 'SET_LOADING':
      return { ...state, isLoading: action.loading }
    case 'SET_PERMISSIONS':
      return { ...state, hasPermission: action.hasPermission, hasChatDb: action.hasChatDb }
    case 'SET_STATS':
      return { ...state, stats: action.stats }
    case 'SET_WRAPPED':
      return { ...state, wrapped: action.wrapped }
    case 'SET_HOURLY':
      return { ...state, hourly: action.hourly }
    case 'SET_DAY_OF_WEEK':
      return { ...state, dayOfWeek: action.dayOfWeek }
    case 'SET_MONTHLY':
      return { ...state, monthly: action.monthly }
    case 'SET_CONTACTS':
      return { ...state, contacts: action.contacts }
    case 'SET_WORDS':
      return { ...state, words: action.words }
    case 'SET_ALL_DATA':
      return { ...state, ...action.payload }
    default:
      return state
  }
}

interface AppContextValue {
  state: AppState
  setTab: (tab: TabValue) => void
  selectContact: (contact: string | null) => void
  selectedContactData: ResolvedContact | null
  loadData: () => Promise<void>
  checkPermissions: () => Promise<void>
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState)

  const setTab = useCallback((tab: TabValue) => {
    dispatch({ type: 'SET_TAB', tab })
  }, [])

  const selectContact = useCallback((contact: string | null) => {
    dispatch({ type: 'SELECT_CONTACT', contact })
  }, [])

  const selectedContactData = state.selectedContact
    ? state.contacts.find(c => c.contact === state.selectedContact) || null
    : null

  const checkPermissions = useCallback(async () => {
    try {
      const permissions = await window.electron.checkPermissions()
      dispatch({
        type: 'SET_PERMISSIONS',
        hasPermission: permissions.has_full_disk_access,
        hasChatDb: permissions.chat_db_exists
      })
      return permissions
    } catch {
      dispatch({ type: 'SET_PERMISSIONS', hasPermission: false, hasChatDb: false })
      return { has_full_disk_access: false, chat_db_exists: false }
    }
  }, [])

  const loadData = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', loading: true })
    
    try {
      const [stats, wrapped, hourly, dayOfWeek, monthly, contacts, words] = await Promise.all([
        window.electron.getStats(),
        window.electron.getWrappedStats(),
        window.electron.getHourlyStats(),
        window.electron.getDayOfWeekStats(),
        window.electron.getMonthlyStats(),
        window.electron.getTopContactsResolved(100),
        window.electron.getMostUsedWords(30)
      ])

      dispatch({
        type: 'SET_ALL_DATA',
        payload: {
          stats,
          wrapped,
          hourly,
          dayOfWeek,
          monthly,
          contacts,
          words,
          isLoading: false
        }
      })
    } catch (error) {
      console.error('Failed to load data:', error)
      dispatch({ type: 'SET_LOADING', loading: false })
    }
  }, [])

  useEffect(() => {
    async function init() {
      const permissions = await checkPermissions()
      if (permissions.has_full_disk_access && permissions.chat_db_exists) {
        await loadData()
      } else {
        dispatch({ type: 'SET_LOADING', loading: false })
      }
    }
    init()
  }, [checkPermissions, loadData])

  const value: AppContextValue = {
    state,
    setTab,
    selectContact,
    selectedContactData,
    loadData,
    checkPermissions
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used within AppProvider')
  }
  return context
}

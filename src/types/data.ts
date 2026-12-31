export type RealmMode = 'divine' | 'twilight'
export type LangMode = 'en' | 'id'
export type TimezoneKey = 'WIB' | 'WITA' | 'WIT' | 'UTC'
export type AppPhase =
  | 'PRELOADER'
  | 'COVER_360'
  | 'DASHBOARD_PORTAL'
  | 'TRANSITION_3S'
  | 'SPATIAL_TOUR'

export type StationIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

export interface BilingualText {
  en: string
  id: string
}

export interface Gallery360Item {
  id: string
  index: number
  path: string
  title: BilingualText
  subtitle: BilingualText
  caption: BilingualText
}

export interface Gallery360Data {
  title: BilingualText
  items: Gallery360Item[]
}

export interface BiodataField {
  id: string
  label: BilingualText
  value: BilingualText
}

export interface PreferenceItem {
  icon: string
  en: string
  id: string
}

export interface BiodataData {
  meta: {
    name: string
    nicknames: string
    channelName: string
    channelId: string
    agency: string
    agencyFull: string
    generation: string
    genMates: string[]
    subscriberCount: string
    oshiMark: string
    tagline: BilingualText
  }
  intro: {
    greeting: BilingualText
    summary: BilingualText
    bio: BilingualText
  }
  stats: Array<{
    key: string
    label: BilingualText
    value: BilingualText
  }>
  fields: BiodataField[]
  likes: PreferenceItem[]
  dislikes: PreferenceItem[]
}

export interface LoreMonolith {
  id: string
  numeral: string
  tag: BilingualText
  title: BilingualText
  body: BilingualText
}

export interface CostumeSide {
  path: string
  name: BilingualText
  tag: BilingualText
  description: BilingualText
}

export interface CostumePair {
  id: string
  index: number
  divine: CostumeSide
  twilight: CostumeSide
}

export interface LoreData {
  monoliths: LoreMonolith[]
  costumes: CostumePair[]
}

export type VideoCategory = 'all' | 'live' | 'cover' | 'shorts'

export interface VideoItem {
  id: string
  url: string
  category: Exclude<VideoCategory, 'all'>
  badge: BilingualText
  title: BilingualText
  description: BilingualText
  meta: string
  published: string
}

export interface VideosData {
  channelHandle: string
  channelId: string
  subscriberCount: string
  updatedAt: string
  videos: VideoItem[]
}

export interface Pos04SlotSide {
  path: string
  tag: string
  title: BilingualText
}

export interface Pos04SlotItem {
  id: string
  index: number
  placement: 'curved_wall' | 'overhead_stream'
  rowIndex: number
  divine: Pos04SlotSide
  twilight: Pos04SlotSide
}

export interface Pos04GalleryData {
  totalSlots: number
  curvedRows: number
  itemsPerRow: number
  overheadCount: number
  items: Pos04SlotItem[]
}

export interface ScheduleSlot {
  id: string
  dayOfWeek: number
  dayShort: BilingualText
  dayFull: BilingualText
  timeWib: string
  durationHours: number
  type: BilingualText
  title: BilingualText
  note: BilingualText
}

export interface ScheduleData {
  baseTimezone: TimezoneKey
  baseOffset: number
  note: BilingualText
  slots: ScheduleSlot[]
}

export interface ArchiveData {
  hashtags: Array<{ tag: string; label: BilingualText }>
  rules: Array<{ index: number; en: string; id: string }>
  support: {
    trakteerUrl: string
    youtubeUrl: string
    title: BilingualText
    description: BilingualText
  }
  socials: Array<{
    id: string
    name: string
    handle: string
    url: string
  }>
  credits: Array<{
    role: BilingualText
    name: string
    url: string | null
  }>
  businessEmail: string
}

export interface LightboxPayload {
  title: string
  subtitle?: string
  caption?: string
  assetPath: string
  realm: RealmMode
  variant: 'character' | 'card' | 'pos04'
  slotIndex?: number
}

export interface SiteDataset {
  gallery360: Gallery360Data | null
  biodata: BiodataData | null
  lore: LoreData | null
  videos: VideosData | null
  pos04Gallery: Pos04GalleryData | null
  schedule: ScheduleData | null
  archive: ArchiveData | null
}

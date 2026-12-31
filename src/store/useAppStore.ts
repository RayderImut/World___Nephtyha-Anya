import { create } from 'zustand'
import type {
  AppPhase,
  ArchiveData,
  BiodataData,
  Gallery360Data,
  LangMode,
  LightboxPayload,
  LoreData,
  Pos04GalleryData,
  RealmMode,
  ScheduleData,
  SiteDataset,
  StationIndex,
  TimezoneKey,
  VideoCategory,
  VideoItem,
  VideosData,
} from '../types/data'

export interface StationMeta {
  index: StationIndex
  code: string
  divineName: string
  twilightName: string
  labelEn: string
  labelId: string
  t: number
}

export const STATIONS: StationMeta[] = [
  {
    index: 0,
    code: '00',
    divineName: 'Sunlit Welcome Courtyard',
    twilightName: 'Obsidian Welcome Ruins',
    labelEn: 'Welcome',
    labelId: 'Beranda',
    t: 0 / 9,
  },
  {
    index: 1,
    code: '01',
    divineName: 'Pastel Sanctuary',
    twilightName: 'Fractured Mirror Hall',
    labelEn: 'Profile',
    labelId: 'Profil',
    t: 1 / 9,
  },
  {
    index: 2,
    code: '02',
    divineName: 'Solar Obelisk & Costumes',
    twilightName: 'Corrupted Obelisk & Costumes',
    labelEn: 'Lore & Costumes',
    labelId: 'Lore & Kostum',
    t: 2 / 9,
  },
  {
    index: 3,
    code: '03',
    divineName: 'Golden Media Vortex',
    twilightName: 'Cyber Media Vortex',
    labelEn: 'Media Hub',
    labelId: 'Media',
    t: 3 / 9,
  },
  {
    index: 4,
    code: '04',
    divineName: 'The Lotus Reflective Chamber',
    twilightName: 'The Obsidian Reflective Chamber',
    labelEn: 'Reflective Chamber',
    labelId: 'Ruang Galeri',
    t: 4 / 9,
  },
  {
    index: 5,
    code: '05',
    divineName: 'Chronos Sundial',
    twilightName: 'Eclipse Sundial',
    labelEn: 'Schedule',
    labelId: 'Jadwal',
    t: 5 / 9,
  },
  {
    index: 6,
    code: '06',
    divineName: "Sacred Archive (Mummy's Nexus)",
    twilightName: "Forbidden Archive (Mummy's Nexus)",
    labelEn: 'Archive & Rules',
    labelId: 'Tagar & Aturan',
    t: 6 / 9,
  },
  {
    index: 7,
    code: '07',
    divineName: 'The Offering Altar',
    twilightName: 'The Twilight Offering Altar',
    labelEn: 'Support & Credits',
    labelId: 'Dukungan',
    t: 7 / 9,
  },
  {
    index: 8,
    code: '08',
    divineName: 'Solar Cinema Sanctuary',
    twilightName: 'Eclipse Cinema Abyss',
    labelEn: 'Cinema',
    labelId: 'Video',
    t: 8 / 9,
  },
]

interface AppState {
  phase: AppPhase
  loadProgress: number
  activeRealm: RealmMode
  hoveredDashboardRealm: RealmMode | null
  transitionProgress: number
  scrollProgress: number
  currentPos: StationIndex
  realmProgress: Record<RealmMode, number>
  realmLastPos: Record<RealmMode, StationIndex>
  isInsidePos04: boolean
  pos04ChamberBlend: number
  realmMorphProgress: number
  realmMorphActive: boolean
  loopPortalIntensity: number
  jumpRequest: { pos: StationIndex; nonce: number } | null
  lang: LangMode
  timezone: TimezoneKey
  lookSensitivity: number
  skyBrightness: number
  isAudioMuted: boolean
  activeVideo: VideoItem | null
  videoFilter: VideoCategory
  lightboxItem: LightboxPayload | null
  isPortfolioOpen: boolean
  pos07SkyView: null | 'danger_zone' | 'rayder_showcase'
  autoPlayActive: boolean
  autoPlayIntervalSec: number
  cinemaModeActive: boolean
  cinemaRecording: boolean
  selectedLoreId: string
  flippedCostumes: Record<string, boolean>
  toastMessage: string | null
  toastNonce: number
  data: SiteDataset

  setPhase: (phase: AppPhase) => void
  returnToDashboardPortal: () => void
  setLoadProgress: (progress: number) => void
  setHoveredDashboardRealm: (realm: RealmMode | null) => void
  startRealmTransition: (realm: RealmMode) => void
  startAutoPlayTour: (realm: RealmMode, intervalSec: number) => void
  stopAutoPlayTour: () => void
  setTransitionProgress: (p: number) => void
  completeRealmTransition: () => void
  triggerInstantRealmSwitch: () => void
  setRealmMorphState: (active: boolean, progress: number) => void
  setScrollTelemetry: (progress: number, pos: StationIndex, loopIntensity: number) => void
  jumpToPos: (pos: StationIndex) => void
  enterPos04Chamber: () => void
  exitPos04Chamber: (continueToPos05?: boolean) => void
  setPos04ChamberBlend: (blend: number) => void
  toggleLang: () => void
  setTimezone: (tz: TimezoneKey) => void
  setLookSensitivity: (val: number) => void
  setSkyBrightness: (val: number) => void
  toggleAudioMuted: () => void
  setActiveVideo: (video: VideoItem | null) => void
  setVideoFilter: (filter: VideoCategory) => void
  setLightboxItem: (item: LightboxPayload | null) => void
  setPortfolioOpen: (open: boolean) => void
  setPos07SkyView: (view: null | 'danger_zone' | 'rayder_showcase') => void
  setSelectedLoreId: (id: string) => void
  toggleCostumeFlip: (costumeId: string) => void
  startCinemaMode: (record: boolean, realm?: RealmMode) => void
  stopCinemaMode: () => void
  showToast: (message: string) => void
  clearToast: () => void
  loadAllData: () => Promise<void>
}

export function resolvePublicPath(relPath: string): string {
  const base = import.meta.env.BASE_URL || './'
  const cleanBase = base.endsWith('/') ? base : base + '/'
  const cleanRel = relPath.replace(/^\/+/, '')
  return `${cleanBase}${cleanRel}`
}

async function fetchJsonSafe<T>(relPath: string): Promise<T | null> {
  try {
    const res = await fetch(resolvePublicPath(relPath))
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export const useAppStore = create<AppState>((set, get) => ({
  phase: 'PRELOADER',
  loadProgress: 0,
  activeRealm: 'twilight',
  hoveredDashboardRealm: null,
  transitionProgress: 0,
  scrollProgress: 0,
  currentPos: 0,
  realmProgress: { divine: 0, twilight: 0 },
  realmLastPos: { divine: 0, twilight: 0 },
  isInsidePos04: false,
  pos04ChamberBlend: 0,
  realmMorphProgress: 0,
  realmMorphActive: false,
  loopPortalIntensity: 0,
  jumpRequest: null,
  lang: 'id',
  timezone: 'WIB',
  lookSensitivity: 1.0,
  skyBrightness: 0.86,
  isAudioMuted: true,
  activeVideo: null,
  videoFilter: 'all',
  lightboxItem: null,
  isPortfolioOpen: false,
  pos07SkyView: null,
  autoPlayActive: false,
  autoPlayIntervalSec: 5,
  cinemaModeActive: false,
  cinemaRecording: false,
  selectedLoreId: 'divine-origin',
  flippedCostumes: {},
  toastMessage: null,
  toastNonce: 0,
  data: {
    gallery360: null,
    biodata: null,
    lore: null,
    videos: null,
    pos04Gallery: null,
    schedule: null,
    archive: null,
  },

  setPhase: (phase) =>
    set((state) => ({
      phase,
      pos07SkyView: null,
      autoPlayActive: phase === 'SPATIAL_TOUR' || phase === 'TRANSITION_3S' ? state.autoPlayActive : false,
    })),
  returnToDashboardPortal: () => {
    const st = get()
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0)
    }
    set({
      phase: 'DASHBOARD_PORTAL',
      hoveredDashboardRealm: null,
      isInsidePos04: false,
      pos04ChamberBlend: 0,
      pos07SkyView: null,
      autoPlayActive: false,
      activeVideo: null,
      lightboxItem: null,
      transitionProgress: 0,
      realmProgress: { ...st.realmProgress, [st.activeRealm]: st.scrollProgress },
      realmLastPos: { ...st.realmLastPos, [st.activeRealm]: st.currentPos },
    })
  },
  setLoadProgress: (loadProgress) => set({ loadProgress }),
  setHoveredDashboardRealm: (hoveredDashboardRealm) => set({ hoveredDashboardRealm }),

  startRealmTransition: (realm) =>
    set((state) => ({
      activeRealm: realm,
      hoveredDashboardRealm: realm,
      phase: 'TRANSITION_3S',
      transitionProgress: 0,
      scrollProgress: state.realmProgress[realm],
      currentPos: state.realmLastPos[realm],
      isInsidePos04: false,
      pos04ChamberBlend: 0,
      pos07SkyView: null,
    })),

  startAutoPlayTour: (realm, intervalSec) => {
    const safeSec = Math.max(1, Math.min(60, Math.round(intervalSec)))
    set((state) => ({
      activeRealm: realm,
      hoveredDashboardRealm: realm,
      phase: 'TRANSITION_3S',
      transitionProgress: 0,
      autoPlayActive: true,
      autoPlayIntervalSec: safeSec,
      scrollProgress: 0,
      currentPos: 0,
      realmProgress: { ...state.realmProgress, [realm]: 0 },
      realmLastPos: { ...state.realmLastPos, [realm]: 0 },
      isInsidePos04: false,
      pos04ChamberBlend: 0,
      pos07SkyView: null,
    }))
  },

  stopAutoPlayTour: () => set({ autoPlayActive: false }),

  setTransitionProgress: (transitionProgress) => set({ transitionProgress }),

  completeRealmTransition: () =>
    set((state) => ({
      phase: 'SPATIAL_TOUR',
      transitionProgress: 1,
      scrollProgress: state.realmProgress[state.activeRealm],
      currentPos: state.realmLastPos[state.activeRealm],
    })),

  triggerInstantRealmSwitch: () => {
    const st = get()
    const oldRealm = st.activeRealm
    const nextRealm: RealmMode = oldRealm === 'divine' ? 'twilight' : 'divine'
    const updatedProgress = { ...st.realmProgress, [oldRealm]: st.scrollProgress }
    const updatedLastPos = { ...st.realmLastPos, [oldRealm]: st.currentPos }

    set({
      activeRealm: nextRealm,
      realmProgress: updatedProgress,
      realmLastPos: updatedLastPos,
      scrollProgress: updatedProgress[nextRealm],
      currentPos: updatedLastPos[nextRealm],
      isInsidePos04: false,
      pos04ChamberBlend: 0,
      pos07SkyView: null,
      activeVideo: null,
      lightboxItem: null,
      realmMorphActive: true,
      realmMorphProgress: 0,
      flippedCostumes: {},
    })
  },

  setRealmMorphState: (realmMorphActive, realmMorphProgress) =>
    set({ realmMorphActive, realmMorphProgress }),

  setScrollTelemetry: (progress, pos, loopIntensity) =>
    set((state) => {
      if (
        Math.abs(state.scrollProgress - progress) < 0.0004 &&
        state.currentPos === pos &&
        Math.abs(state.loopPortalIntensity - loopIntensity) < 0.01
      ) {
        return state
      }
      return {
        scrollProgress: progress,
        currentPos: pos,
        loopPortalIntensity: loopIntensity,
        realmProgress: { ...state.realmProgress, [state.activeRealm]: progress },
        realmLastPos: { ...state.realmLastPos, [state.activeRealm]: pos },
      }
    }),

  jumpToPos: (pos) =>
    set((state) => ({
      isInsidePos04: false,
      pos07SkyView: null,
      activeVideo: null,
      lightboxItem: null,
      jumpRequest: { pos, nonce: (state.jumpRequest?.nonce ?? 0) + 1 },
    })),

  enterPos04Chamber: () =>
    set({
      isInsidePos04: true,
      activeVideo: null,
      lightboxItem: null,
    }),

  exitPos04Chamber: (continueToPos05 = false) =>
    set((state) => ({
      isInsidePos04: false,
      lightboxItem: null,
      ...(continueToPos05
        ? { jumpRequest: { pos: 5 as StationIndex, nonce: (state.jumpRequest?.nonce ?? 0) + 1 } }
        : {}),
    })),

  setPos04ChamberBlend: (pos04ChamberBlend) => set({ pos04ChamberBlend }),

  toggleLang: () =>
    set((state) => ({
      lang: state.lang === 'id' ? 'en' : 'id',
    })),

  setTimezone: (timezone) => set({ timezone }),
  setLookSensitivity: (val) =>
    set({ lookSensitivity: Math.max(0.3, Math.min(2.5, Number(val.toFixed(2)))) }),
  setSkyBrightness: (val) =>
    set({ skyBrightness: Math.max(0.5, Math.min(1.2, Number(val.toFixed(2)))) }),

  toggleAudioMuted: () =>
    set((state) => ({
      isAudioMuted: !state.isAudioMuted,
    })),

  setActiveVideo: (activeVideo) => set({ activeVideo }),
  setVideoFilter: (videoFilter) => set({ videoFilter }),
  setLightboxItem: (lightboxItem) => set({ lightboxItem }),
  setPortfolioOpen: (isPortfolioOpen) => set({ isPortfolioOpen }),
  setPos07SkyView: (pos07SkyView) => set({ pos07SkyView, lightboxItem: null }),
  setSelectedLoreId: (selectedLoreId) => set({ selectedLoreId }),

  toggleCostumeFlip: (costumeId) =>
    set((state) => ({
      flippedCostumes: {
        ...state.flippedCostumes,
        [costumeId]: !state.flippedCostumes[costumeId],
      },
    })),

  startCinemaMode: (record, realm) => {
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0)
    }
    set((state) => {
      const targetRealm =
        realm ??
        (state.phase === 'COVER_360'
          ? 'divine'
          : state.phase === 'DASHBOARD_PORTAL'
            ? state.hoveredDashboardRealm ?? state.activeRealm
            : state.activeRealm)
      return {
        phase: 'DASHBOARD_PORTAL',
        activeRealm: targetRealm,
        hoveredDashboardRealm: null,
        transitionProgress: 0,
        scrollProgress: 0,
        currentPos: 0,
        realmProgress: { ...state.realmProgress, [targetRealm]: 0 },
        realmLastPos: { ...state.realmLastPos, [targetRealm]: 0 },
        autoPlayActive: false,
        cinemaModeActive: true,
        cinemaRecording: record,
        isInsidePos04: false,
        pos04ChamberBlend: 0,
        pos07SkyView: null,
        activeVideo: null,
        lightboxItem: null,
        isPortfolioOpen: false,
      }
    })
  },

  stopCinemaMode: () =>
    set({
      cinemaModeActive: false,
      cinemaRecording: false,
    }),

  showToast: (toastMessage) =>
    set((state) => ({
      toastMessage,
      toastNonce: state.toastNonce + 1,
    })),

  clearToast: () => set({ toastMessage: null }),

  loadAllData: async () => {
    const [gallery360, biodata, lore, videos, pos04Gallery, schedule, archive] = await Promise.all([
      fetchJsonSafe<Gallery360Data>('data/gallery360.json'),
      fetchJsonSafe<BiodataData>('data/biodata.json'),
      fetchJsonSafe<LoreData>('data/lore.json'),
      fetchJsonSafe<VideosData>('data/videos.json'),
      fetchJsonSafe<Pos04GalleryData>('data/pos04_gallery.json'),
      fetchJsonSafe<ScheduleData>('data/schedule.json'),
      fetchJsonSafe<ArchiveData>('data/archive.json'),
    ])
    set({
      data: {
        gallery360,
        biodata,
        lore,
        videos,
        pos04Gallery,
        schedule,
        archive,
      },
    })
  },
}))

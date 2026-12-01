import { create } from "zustand";
import { atlas } from "../algorithms/layout/generateAtlas";

export type Quality = "auto" | "low" | "medium" | "high";
type Focus =
  | { kind: "overview" }
  | { kind: "galaxy"; id: string }
  | { kind: "node"; id: string };

interface AtlasState {
  entered: boolean;
  introPlaying: boolean;
  activeGalaxy: string | null;
  selectedId: string | null;
  hoverId: string | null;
  hoverPoint: { x: number; y: number } | null;
  searchOpen: boolean;
  settingsOpen: boolean;
  navigatorOpen: boolean;
  query: string;
  filter: string;
  quality: Quality;
  autoLow: boolean;
  performance: {
    fps: number;
    calls: number;
    geometries: number;
    textures: number;
    heapMb: number | null;
  } | null;
  reducedMotion: boolean;
  showLinks: boolean;
  paused: boolean;
  focus: Focus;
  focusRevision: number;
  enter: () => void;
  skipIntro: () => void;
  finishIntro: () => void;
  selectNode: (id: string) => void;
  focusGalaxy: (id: string) => void;
  reset: () => void;
  escape: () => void;
  setHover: (
    id: string | null,
    point?: { x: number; y: number } | null,
  ) => void;
  setSearchOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setNavigatorOpen: (open: boolean) => void;
  setQuery: (value: string) => void;
  setFilter: (value: string) => void;
  setQuality: (value: Quality) => void;
  setAutoLow: (value: boolean) => void;
  setPerformance: (value: {
    fps: number;
    calls: number;
    geometries: number;
    textures: number;
    heapMb: number | null;
  }) => void;
  setReducedMotion: (value: boolean) => void;
  setShowLinks: (value: boolean) => void;
  setPaused: (value: boolean) => void;
}

export const useAtlasStore = create<AtlasState>((set, get) => ({
  entered: false,
  introPlaying: false,
  activeGalaxy: null,
  selectedId: null,
  hoverId: null,
  hoverPoint: null,
  searchOpen: false,
  settingsOpen: false,
  navigatorOpen: false,
  query: "",
  filter: "all",
  quality: "auto",
  autoLow: false,
  reducedMotion:
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false,
  showLinks: true,
  paused: false,
  focus: { kind: "overview" },
  focusRevision: 0,
  performance: null,
  enter: () =>
    set((s) => ({
      entered: true,
      introPlaying: !s.reducedMotion,
      focus: { kind: "overview" },
      focusRevision: s.focusRevision + 1,
    })),
  skipIntro: () =>
    set((s) => ({
      introPlaying: false,
      focus: { kind: "overview" },
      focusRevision: s.focusRevision + 1,
    })),
  finishIntro: () => set({ introPlaying: false }),
  selectNode: (id) =>
    set((s) => ({
      entered: true,
      introPlaying: false,
      activeGalaxy: atlas.byId.get(id)?.galaxyId ?? s.activeGalaxy,
      selectedId: id,
      searchOpen: false,
      navigatorOpen: false,
      settingsOpen: false,
      focus: { kind: "node", id },
      focusRevision: s.focusRevision + 1,
    })),
  focusGalaxy: (id) =>
    set((s) => ({
      entered: true,
      introPlaying: false,
      activeGalaxy: id,
      selectedId: null,
      navigatorOpen: false,
      searchOpen: false,
      focus: { kind: "galaxy", id },
      focusRevision: s.focusRevision + 1,
    })),
  reset: () =>
    set((s) => ({
      activeGalaxy: null,
      selectedId: null,
      focus: { kind: "overview" },
      focusRevision: s.focusRevision + 1,
    })),
  escape: () => {
    const s = get();
    if (s.searchOpen) set({ searchOpen: false });
    else if (s.settingsOpen) set({ settingsOpen: false });
    else if (s.navigatorOpen) set({ navigatorOpen: false });
    else if (s.selectedId)
      set((v) => ({
        selectedId: null,
        focus: s.activeGalaxy
          ? { kind: "galaxy", id: s.activeGalaxy }
          : { kind: "overview" },
        focusRevision: v.focusRevision + 1,
      }));
    else if (s.activeGalaxy) get().reset();
  },
  setHover: (id, point = null) => set({ hoverId: id, hoverPoint: point }),
  setSearchOpen: (open) =>
    set({ searchOpen: open, settingsOpen: false, navigatorOpen: false }),
  setSettingsOpen: (open) =>
    set({ settingsOpen: open, searchOpen: false, navigatorOpen: false }),
  setNavigatorOpen: (open) =>
    set({ navigatorOpen: open, searchOpen: false, settingsOpen: false }),
  setQuery: (query) => set({ query }),
  setFilter: (filter) => set({ filter }),
  setQuality: (quality) => set({ quality }),
  setAutoLow: (autoLow) => set({ autoLow }),
  setPerformance: (performance) => set({ performance }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setShowLinks: (showLinks) => set({ showLinks }),
  setPaused: (paused) => set({ paused }),
}));

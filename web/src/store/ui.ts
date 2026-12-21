import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Track } from "../lib/api";

export type RightPanel = "now-playing" | "queue" | null;

interface Toast {
  id: number;
  message: string;
}

interface UiState {
  rightPanel: RightPanel;
  sidebarCollapsed: boolean;
  editingTrack: Track | null;
  editingLyrics: Track | null;
  toasts: Toast[];
  togglePanel: (panel: Exclude<RightPanel, null>) => void;
  toggleSidebar: () => void;
  editTrack: (t: Track | null) => void;
  editLyrics: (t: Track | null) => void;
  toast: (message: string) => void;
}

let toastId = 0;

export const useUi = create<UiState>()(
  persist(
    (set, get) => ({
      rightPanel: "now-playing",
      sidebarCollapsed: false,
      editingTrack: null,
      editingLyrics: null,
      toasts: [],
      togglePanel: (panel) => set({ rightPanel: get().rightPanel === panel ? null : panel }),
      toggleSidebar: () => set({ sidebarCollapsed: !get().sidebarCollapsed }),
      editTrack: (editingTrack) => set({ editingTrack }),
      editLyrics: (editingLyrics) => set({ editingLyrics }),
      toast: (message) => {
        const id = ++toastId;
        set({ toasts: [...get().toasts, { id, message }] });
        setTimeout(() => set({ toasts: get().toasts.filter((t) => t.id !== id) }), 3000);
      },
    }),
    { name: "fucaletras-ui", partialize: (s) => ({ rightPanel: s.rightPanel, sidebarCollapsed: s.sidebarCollapsed }) },
  ),
);

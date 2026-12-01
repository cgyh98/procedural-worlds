import { create } from 'zustand'

// UI-only state (nothing in the 3D world reads it).
//   recording    record mode (H): hides the slider panel and the timeline controls,
//                keeps only the active step in the depth gauge. For recording the video.
//   take         bumped by R (restart the plate): the scene and camera remount and
//                the plate's preset night is applied, for a clean retake.
//   detailsOpen  whether the concept card shows the long explanation. Kept here (not
//                in the card) so it stays the same when you move to the next plate.
type UiState = {
  recording: boolean
  detailsOpen: boolean
  adjustOpen: boolean // the parameter drawer (optional: closed by default)
  setAdjustOpen: (v: boolean) => void
  take: number
  restartTake: () => void
  toggleRecording: () => void
  setDetailsOpen: (v: boolean) => void
}

export const useUi = create<UiState>((set) => ({
  recording: false,
  detailsOpen: false,
  adjustOpen: false,
  setAdjustOpen: (adjustOpen) => set({ adjustOpen }),
  take: 0,
  restartTake: () => set((s) => ({ take: s.take + 1 })),
  toggleRecording: () => set((s) => ({ recording: !s.recording })),
  setDetailsOpen: (detailsOpen) => set({ detailsOpen }),
}))

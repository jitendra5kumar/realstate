/**
 * Loading state for the opening scene. Kept outside React and free of three.js,
 * so the loader paints with the first HTML and costs nothing extra to download.
 */
type State = { progress: number; ready: boolean };
let state: State = { progress: 0, ready: false };
const subs = new Set<() => void>();
const set = (next: State) => {
  state = next;
  subs.forEach((f) => f());
};

export const boot = {
  get: () => state,
  /** Real load progress, 0 to 1. It never moves backwards. */
  report: (progress: number) => {
    if (!state.ready && progress > state.progress) set({ ...state, progress: Math.min(progress, 0.97) });
  },
  finish: () => {
    if (!state.ready) set({ progress: 1, ready: true });
  },
  subscribe: (f: () => void) => {
    subs.add(f);
    return () => {
      subs.delete(f);
    };
  },
};

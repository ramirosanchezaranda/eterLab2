// ── Estado de app simple ──

export const appState = {
  paused: false,
};

export function togglePaused(): boolean {
  appState.paused = !appState.paused;
  return appState.paused;
}

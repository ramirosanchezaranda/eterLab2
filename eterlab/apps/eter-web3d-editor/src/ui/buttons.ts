/**
 * Handlers de botones UI.
 * Asocia eventos de click a funciones principales.
 */
export function setupButtonHandlers(
  {
    addSphere,
    addPlane,
    addMetaballs,
    deleteSelected,
    frameSelected,
    togglePause,
    applyMaterialPreset,
    makeChrome,
    makeGlass,
    makeIridescent,
  }: {
    addSphere: () => void;
    addPlane: () => void;
    addMetaballs: () => void;
    deleteSelected: () => void;
    frameSelected: () => void;
    togglePause: () => void;
    applyMaterialPreset: (fn: () => any) => void;
    makeChrome: () => any;
    makeGlass: () => any;
    makeIridescent: () => any;
  },
  btnPlayPause: HTMLElement | null,
) {
  document.getElementById("btnAddSphere")?.addEventListener("click", addSphere);
  document.getElementById("btnAddPlane")?.addEventListener("click", addPlane);
  document.getElementById("btnAddMetaballs")?.addEventListener("click", addMetaballs);
  document.getElementById("btnDelete")?.addEventListener("click", deleteSelected);
  document.getElementById("btnFrame")?.addEventListener("click", frameSelected);

  if (btnPlayPause) {
    btnPlayPause.addEventListener("click", togglePause);
  }

  document
    .getElementById("matChrome")
    ?.addEventListener("click", () => applyMaterialPreset(makeChrome));
  document
    .getElementById("matGlass")
    ?.addEventListener("click", () => applyMaterialPreset(makeGlass));
  document
    .getElementById("matIridescent")
    ?.addEventListener("click", () => applyMaterialPreset(makeIridescent));
}

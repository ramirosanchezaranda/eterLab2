// @ts-nocheck
// eter-draw-lab — centralized DOM element registry

export const canvas    = document.getElementById("c") as HTMLCanvasElement;
export const overlay   = document.getElementById("drawOverlay") as HTMLCanvasElement;
export const statusText = document.getElementById("statusText")!;
export const layersEl  = document.getElementById("layers")!;
export const selName   = document.getElementById("selName")!;
export const toolModePill = document.getElementById("toolModePill")!;

export const bgColorEl   = document.getElementById("bgColor") as HTMLInputElement;
export const matColorEl  = document.getElementById("matColor") as HTMLInputElement;
export const slidersMat  = document.getElementById("slidersMat")!;
export const slidersDof  = document.getElementById("slidersDof")!;
export const slidersLight = document.getElementById("slidersLight")!;
export const slidersExtrude = document.getElementById("slidersExtrude")!;
export const slidersSmooth  = document.getElementById("slidersSmooth")!;
export const smoothOnEl  = document.getElementById("smoothOn") as HTMLInputElement;

export const presetListEl    = document.getElementById("presetList")!;
export const fileImportPreset = document.getElementById("fileImportPreset") as HTMLInputElement;
export const fileGlb         = document.getElementById("fileGlb") as HTMLInputElement;

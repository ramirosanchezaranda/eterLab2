// ── Registro de elementos DOM ──

export const canvas = document.getElementById('gl') as HTMLCanvasElement;
export const statusText = document.getElementById('statusText')!;
export const statusSub = document.getElementById('statusSub')!;
export const layersEl = document.getElementById('layers')!;
export const selName = document.getElementById('selName')!;

export const bgAEl = document.getElementById('bgA') as HTMLInputElement;
export const bgBEl = document.getElementById('bgB') as HTMLInputElement;
export const matColorEl = document.getElementById('matColor') as HTMLInputElement;
export const emColorEl = document.getElementById('emColor') as HTMLInputElement;

export const slidersRender = document.getElementById('slidersRender')!;
export const slidersBG = document.getElementById('slidersBG')!;
export const slidersMat = document.getElementById('slidersMat')!;

export const globalModeEl = document.getElementById('globalMode') as HTMLSelectElement;
export const btnMouse = document.getElementById('btnMouse') as HTMLButtonElement;
export const btnToggleNodes = document.getElementById('btnToggleNodes') as HTMLButtonElement;
export const btnSavePreset = document.getElementById('btnSavePreset') as HTMLButtonElement;
export const btnLoadPreset = document.getElementById('btnLoadPreset') as HTMLButtonElement;

export const nodeOverlay = document.getElementById('nodeOverlay')!;
export const nodeSvg = document.getElementById('nodeSvg') as unknown as SVGSVGElement;

export const btnAddSphere = document.getElementById('btnAddSphere') as HTMLButtonElement;
export const btnAddTorus = document.getElementById('btnAddTorus') as HTMLButtonElement;
export const btnAddParticles = document.getElementById('btnAddParticles') as HTMLButtonElement;
export const btnAddSmoke = document.getElementById('btnAddSmoke') as HTMLButtonElement;
export const btnDelete = document.getElementById('btnDelete') as HTMLButtonElement;
export const btnClear = document.getElementById('btnClear') as HTMLButtonElement;
export const btnFrame = document.getElementById('btnFrame') as HTMLButtonElement;
export const btnPause = document.getElementById('btnPause') as HTMLButtonElement;

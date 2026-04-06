// ── Registro centralizado de elementos DOM ──

export const canvas    = document.getElementById('c') as HTMLCanvasElement;
export const overlay   = document.getElementById('overlay') as HTMLCanvasElement;
export const statusText = document.getElementById('statusText')!;

export const pinsListEl  = document.getElementById('pinsList')!;
export const pinSelLabel = document.getElementById('pinSelLabel')!;

export const shapeTypeEl  = document.getElementById('shapeType') as HTMLSelectElement;

export const bgTopEl      = document.getElementById('bgTop') as HTMLInputElement;
export const bgBottomEl   = document.getElementById('bgBottom') as HTMLInputElement;
export const glassTintEl  = document.getElementById('glassTint') as HTMLInputElement;
export const lightColorEl = document.getElementById('lightColor') as HTMLInputElement;

export const slidersShape  = document.getElementById('slidersShape')!;
export const slidersPin    = document.getElementById('slidersPin')!;
export const slidersRender = document.getElementById('slidersRender')!;

export const btnPlayPause = document.getElementById('btnPlayPause') as HTMLButtonElement;
export const btnDeletePin = document.getElementById('btnDeletePin') as HTMLButtonElement;
export const btnNewSeed   = document.getElementById('btnNewSeed') as HTMLButtonElement;
export const btnReset     = document.getElementById('btnReset') as HTMLButtonElement;
export const btnAddPin    = document.getElementById('btnAddPin') as HTMLButtonElement;
export const btnClearPins = document.getElementById('btnClearPins') as HTMLButtonElement;
export const btnPng       = document.getElementById('btnPng') as HTMLButtonElement;
export const btnRec       = document.getElementById('btnRec') as HTMLButtonElement;
export const btnStop      = document.getElementById('btnStop') as HTMLButtonElement;

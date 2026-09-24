/** Contexto 2D de un canvas. getContext solo devuelve null si el canvas ya tiene otro tipo de contexto. */
export function context2d(
  canvas: HTMLCanvasElement,
  options?: CanvasRenderingContext2DSettings,
): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d", options);
  if (!ctx) throw new Error("Canvas 2D no disponible");
  return ctx;
}

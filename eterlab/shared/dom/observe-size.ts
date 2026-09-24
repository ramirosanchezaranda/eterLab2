/**
 * Llama a `onResize` cada vez que cambia el tamaño en pantalla de `el`: ventana,
 * paneles que se pliegan, rotación del dispositivo. `window.resize` no cubre los
 * cambios de layout internos, por eso se usa ResizeObserver.
 *
 * El observer dispara una vez al empezar, así que no hace falta un resize inicial.
 * Devuelve la función para dejar de observar.
 */
export function observeSize(el: Element, onResize: () => void): () => void {
  const observer = new ResizeObserver(() => onResize());
  observer.observe(el);
  return () => observer.disconnect();
}

type Child = Node | string | null | undefined | false;

/**
 * Crea un elemento con atributos e hijos. Los strings se insertan como texto,
 * nunca como HTML, así que no hay riesgo de inyección (a diferencia de innerHTML).
 *
 *   el("a", { class: "btn", href: "/x" }, "Abrir")
 */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, string> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  for (const child of children) {
    if (child) node.append(child);
  }
  return node;
}

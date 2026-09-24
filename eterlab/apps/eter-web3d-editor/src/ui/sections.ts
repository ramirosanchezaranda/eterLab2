// Secciones plegables del panel izquierdo (.section-header + contenido siguiente).
export function initCollapsibleSections(): void {
  for (const header of document.querySelectorAll<HTMLElement>(".section-header")) {
    header.addEventListener("click", () => {
      const content = header.nextElementSibling;
      const arrow = header.querySelector(".layer-expand");
      if (!content) return;
      const collapsed = content.classList.toggle("collapsed");
      if (arrow) arrow.textContent = collapsed ? "▶" : "▼";
    });
  }
}

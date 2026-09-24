import { readStorage, writeStorage } from "../dom/storage";

type Side = "left" | "right";

// La flecha apunta hacia donde se mueve el panel al hacer click.
const ARROW: Record<Side, { expanded: string; collapsed: string }> = {
  left: { expanded: "◀", collapsed: "▶" },
  right: { expanded: "▶", collapsed: "◀" },
};

function bindToggle(app: Element, side: Side): void {
  const button = document.getElementById(`${side}Toggle`);
  if (!button) return;

  const className = `${side}-collapsed`;
  const storageKey = `${side}Collapsed`;

  const apply = (collapsed: boolean) => {
    app.classList.toggle(className, collapsed);
    button.textContent = collapsed ? ARROW[side].collapsed : ARROW[side].expanded;
    button.setAttribute("aria-expanded", String(!collapsed));
  };

  apply(readStorage(storageKey) === "true");

  button.addEventListener("click", () => {
    const collapsed = !app.classList.contains(className);
    apply(collapsed);
    writeStorage(storageKey, String(collapsed));
  });
}

/** Conecta los botones #leftToggle / #rightToggle (si existen) con las clases de `.app`. */
export function initSidebarToggle(): void {
  const app = document.querySelector(".app");
  if (!app) return;
  bindToggle(app, "left");
  bindToggle(app, "right");
}

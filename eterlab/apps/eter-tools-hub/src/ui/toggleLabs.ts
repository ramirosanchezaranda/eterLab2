// Lógica de toggle para mostrar/ocultar labs
import { renderGrid } from "./grid";

let showLabs = true;

export function setupToggle() {
  const toggle = document.getElementById("toggleLabs");
  if (!toggle) return;
  toggle.onclick = () => {
    showLabs = !showLabs;
    renderGrid(showLabs);
    toggle.textContent = showLabs ? "Ocultar labs" : "Mostrar labs";
  };
  renderGrid(showLabs);
}

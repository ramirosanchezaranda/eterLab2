// Entry point principal para ETER Tools Hub
import { setEnvLabel } from "./ui/env";
import { setupToggle } from "./ui/toggleLabs";

document.addEventListener("DOMContentLoaded", () => {
  setEnvLabel();
  setupToggle();
});

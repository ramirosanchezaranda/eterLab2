// Atajos globales del editor. Los del gizmo (W/E/R/G/Shift) viven en core/shortcuts.
import { deleteSelection, select } from "../actions";
import { togglePause, clock } from "../core/loop";
import { setQualityPreset } from "../core/quality";
import { frameSelected } from "../core/selection";
import type { Editor } from "../editor";
import { btnPlayPause } from "../ui/dom";
import { refreshRenderUI } from "../ui/render";

const QUALITY_BY_DIGIT = {
  Digit1: "low",
  Digit2: "medium",
  Digit3: "high",
  Digit4: "ultra",
} as const;

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

export function togglePlayback(): void {
  togglePause(clock, btnPlayPause);
}

export function initKeyboardShortcuts({ scene, camera, orbit }: Editor): void {
  window.addEventListener("keydown", (e) => {
    if (isTyping(e.target)) return;

    if (e.ctrlKey && e.code in QUALITY_BY_DIGIT) {
      setQualityPreset(QUALITY_BY_DIGIT[e.code as keyof typeof QUALITY_BY_DIGIT]);
      refreshRenderUI();
      return;
    }

    switch (e.code) {
      case "Space":
        e.preventDefault();
        togglePlayback();
        break;
      case "Delete":
      case "Backspace":
        deleteSelection(scene);
        break;
      case "KeyF":
        frameSelected(camera, orbit);
        break;
      case "Escape":
        select(scene, null);
        break;
    }
  });
}

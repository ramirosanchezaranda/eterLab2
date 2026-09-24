// Sidebar collapse/expand toggle utility
export function initSidebarToggle() {
  const appEl = document.querySelector(".app");
  const leftToggle = document.getElementById("leftToggle");
  const rightToggle = document.getElementById("rightToggle");

  // Left sidebar toggle
  if (leftToggle && appEl) {
    const isCollapsed = localStorage.getItem("leftCollapsed") === "true";
    if (isCollapsed) {
      appEl.classList.add("left-collapsed");
      (leftToggle as HTMLButtonElement).textContent = "▶";
    }

    leftToggle.addEventListener("click", () => {
      if (!appEl) return;
      const collapsed = appEl.classList.toggle("left-collapsed");
      (leftToggle as HTMLButtonElement).textContent = collapsed ? "▶" : "◀";
      localStorage.setItem("leftCollapsed", String(collapsed));
    });
  }

  // Right sidebar toggle (if exists)
  if (rightToggle && appEl) {
    const isCollapsed = localStorage.getItem("rightCollapsed") === "true";
    if (isCollapsed) {
      appEl.classList.add("right-collapsed");
      (rightToggle as HTMLButtonElement).textContent = "▶";
    }

    rightToggle.addEventListener("click", () => {
      if (!appEl) return;
      const collapsed = appEl.classList.toggle("right-collapsed");
      (rightToggle as HTMLButtonElement).textContent = collapsed ? "▶" : "◀";
      localStorage.setItem("rightCollapsed", String(collapsed));
    });
  }
}

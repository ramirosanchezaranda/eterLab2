// Sidebar collapse/expand toggle utility
export function initSidebarToggle() {
  const appEl = document.querySelector('.app');
  const leftToggle = document.getElementById('leftToggle');
  const rightToggle = document.getElementById('rightToggle');

  // Left sidebar toggle
  if (leftToggle && appEl) {
    const isCollapsed = localStorage.getItem('leftCollapsed') === 'true';
    if (isCollapsed) {
      appEl.classList.add('left-collapsed');
      leftToggle.textContent = '▶';
    }

    leftToggle.addEventListener('click', () => {
      const collapsed = appEl!.classList.toggle('left-collapsed');
      leftToggle.textContent = collapsed ? '▶' : '◀';
      localStorage.setItem('leftCollapsed', String(collapsed));
    });
  }

  // Right sidebar toggle (if exists)
  if (rightToggle && appEl) {
    const isCollapsed = localStorage.getItem('rightCollapsed') === 'true';
    if (isCollapsed) {
      appEl.classList.add('right-collapsed');
      rightToggle.textContent = '▶';
    }

    rightToggle.addEventListener('click', () => {
      const collapsed = appEl!.classList.toggle('right-collapsed');
      rightToggle.textContent = collapsed ? '▶' : '◀';
      localStorage.setItem('rightCollapsed', String(collapsed));
    });
  }
}  

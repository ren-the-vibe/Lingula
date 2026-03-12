// Context menu component
const ContextMenu = {
  show(x, y, items) {
    const menu = document.getElementById('context-menu');
    menu.innerHTML = items.map(item => {
      if (item.separator) return '<div class="context-menu-separator"></div>';
      return `<div class="context-menu-item ${item.danger ? 'danger' : ''}" data-action="${item.action}">
        <span>${item.label}</span>
        ${item.shortcut ? `<span class="context-menu-shortcut">${item.shortcut}</span>` : ''}
      </div>`;
    }).join('');

    // Position
    menu.style.left = `${x}px`;
    menu.style.top = `${y}px`;
    menu.classList.remove('hidden');

    // Keep within viewport
    const rect = menu.getBoundingClientRect();
    if (rect.right > window.innerWidth) {
      menu.style.left = `${window.innerWidth - rect.width - 5}px`;
    }
    if (rect.bottom > window.innerHeight) {
      menu.style.top = `${window.innerHeight - rect.height - 5}px`;
    }

    // Click handlers
    for (const item of items) {
      if (item.separator) continue;
      const el = menu.querySelector(`[data-action="${item.action}"]`);
      if (el && item.onClick) {
        el.onclick = () => {
          ContextMenu.hide();
          item.onClick();
        };
      }
    }
  },

  hide() {
    document.getElementById('context-menu').classList.add('hidden');
  }
};

// Close context menu on click anywhere
document.addEventListener('click', () => ContextMenu.hide());
document.addEventListener('contextmenu', (e) => {
  // Close any existing context menu
  ContextMenu.hide();
});

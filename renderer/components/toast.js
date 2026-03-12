// Toast notification component
const Toast = {
  show(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 200ms ease';
      setTimeout(() => toast.remove(), 200);
    }, duration);

    return toast;
  },

  success(msg) { return Toast.show(msg, 'success'); },
  error(msg) { return Toast.show(msg, 'error', 5000); },
  warning(msg) { return Toast.show(msg, 'warning'); },
  info(msg) { return Toast.show(msg, 'info'); }
};

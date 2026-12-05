/**
 * F34 — Visible copy confirmation.
 * A single polite live region (role="status", aria-live="polite") so screen
 * readers announce the message without interrupting the user (F39).
 */
let hideTimer = null;

export function showToast(message) {
  const host = document.getElementById('toast-host');
  if (!host) return;
  host.innerHTML = '';
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.textContent = message;
  host.appendChild(toast);

  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    toast.classList.add('toast--hide');
    setTimeout(() => toast.remove(), 300);
  }, 2400);
}

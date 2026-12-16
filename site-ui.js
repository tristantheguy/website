(function () {
  "use strict";
  const NOTICE_KEY = "tristan-storage-notice-v1";
  const NOTICE_LIFETIME = 180 * 24 * 60 * 60 * 1000;
  const STORAGE_KEYS = [NOTICE_KEY, "tristan-merson-storefront-cart-v1", "diceGameProgression"];
  const AUTH_PREFIXES = ["sb-azuixkurdzbvgsnuotkr-auth-token", "sb-ykfrfjtjfzthumypaxqi-auth-token"];

  function showNotice() {
    let dismissed = false;
    try {
      const timestamp = Number(localStorage.getItem(NOTICE_KEY));
      dismissed = timestamp > 0 && timestamp <= Date.now() && Date.now() - timestamp < NOTICE_LIFETIME;
    } catch (_) { /* The notice still works with storage blocked. */ }
    const notice = document.getElementById("site-storage-notice");
    if (!notice) return;
    notice.hidden = dismissed;
    document.getElementById("storage-notice-dismiss")?.addEventListener("click", () => {
      try { localStorage.setItem(NOTICE_KEY, String(Date.now())); } catch (_) { /* Dismiss for this page only. */ }
      notice.hidden = true;
      document.querySelector("main")?.focus({ preventScroll: true });
    });
    if (location.hash === "storage-notice") notice.hidden = false;
  }

  const requestForm = document.getElementById("privacy-request-form");
  requestForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!requestForm.reportValidity()) return;
    const type = document.getElementById("request-type").value;
    const reference = document.getElementById("request-reference").value.trim();
    const body = `Hello Tristan,\n\nI would like to request: ${type}.\n${reference ? `Relevant account / leaderboard nickname / page: ${reference}\n` : ""}\nPlease reply with any steps needed to verify and process my request.\n`;
    const address = requestForm.dataset.contact;
    const emailLink = document.getElementById("privacy-email-draft");
    emailLink.href = `mailto:${address}?subject=${encodeURIComponent(`Website privacy request: ${type}`)}&body=${encodeURIComponent(body)}`;
    emailLink.hidden = false;
    document.getElementById("privacy-request-status").textContent = "Your draft is ready. Open it in your email app and send it, or email the address above. Nothing has been sent from this page.";
    emailLink.focus();
  });

  const clearForm = document.getElementById("clear-browser-data-form");
  clearForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!clearForm.reportValidity()) return;
    let failed = false;
    for (const storageName of ["localStorage", "sessionStorage"]) {
      try {
        const storage = window[storageName];
        Object.keys(storage).forEach((key) => {
          if (STORAGE_KEYS.includes(key) || AUTH_PREFIXES.some((prefix) => key === prefix || key.startsWith(prefix + "-"))) storage.removeItem(key);
        });
      } catch (_) { failed = true; }
    }
    document.getElementById("clear-browser-data-status").textContent = failed
      ? "Your browser blocked access to some storage. Use its site-data settings to finish clearing data. This does not delete server records."
      : "Saved sign-in details, cart, game progress, and notice preference were removed from this browser. Close other tabs for this site and reload them. Your account and server records have not been deleted.";
    clearForm.reset();
    const notice = document.getElementById("site-storage-notice");
    if (notice) notice.hidden = false;
  });
  showNotice();

  // Keep keyboard and touch targets still. Wrap only the current text, since
  // some button labels are refreshed after the page has loaded.
  const canPull = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  document.querySelectorAll('.site-auth-link, .load-more-btn, .purchase-button, .legacy-tool main > button:first-of-type').forEach((button) => {
    const release = () => {
      button.style.removeProperty('--pull-x');
      button.style.removeProperty('--pull-y');
    };
    button.addEventListener('pointermove', (event) => {
      if (!canPull.matches || event.pointerType !== 'mouse' || button.matches(':disabled')) return;
      if (!button.children.length) {
        const label = document.createElement('span');
        label.className = 'button-label';
        label.append(...button.childNodes);
        button.append(label);
      }
      const box = button.getBoundingClientRect();
      const dx = (event.clientX - box.left) / box.width - 0.5;
      const dy = (event.clientY - box.top) / box.height - 0.5;
      button.style.setProperty('--pull-x', `${dx * 8}px`);
      button.style.setProperty('--pull-y', `${dy * 5}px`);
    });
    button.addEventListener('pointerleave', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('pointerdown', release);
    canPull.addEventListener('change', release);
  });
})();

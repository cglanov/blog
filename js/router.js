/**
 * Lightweight hash router so GitHub Pages supports direct tab URLs
 * (e.g. #Home, #Projects) and browser Back/Forward navigation.
 */

/**
 * Reads the currently requested tab name from window.location.hash.
 * @returns {string}
 */
export function getTabFromHash() {
  const raw = window.location.hash.replace(/^#/, "").trim();
  if (!raw) return "";
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/**
 * Updates the URL hash without triggering a full page reload.
 * @param {string} tabName
 */
export function setTabHash(tabName) {
  const encoded = `#${encodeURIComponent(tabName)}`;
  if (window.location.hash !== encoded) {
    window.history.pushState(null, "", encoded);
  }
}

/**
 * Subscribes to browser hash/history changes.
 * @param {(tabName: string) => void} callback
 */
export function onRouteChange(callback) {
  window.addEventListener("hashchange", () => {
    callback(getTabFromHash());
  });
  window.addEventListener("popstate", () => {
    callback(getTabFromHash());
  });
}

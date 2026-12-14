/**
 * Utilities for detecting and normalizing Google Drive image URLs
 * so shared Drive files render reliably in <img> elements on GitHub Pages.
 */

const URL_PATTERN = /^(https?:\/\/|\/\/)/i;

/**
 * Returns true if the given string looks like a web URL.
 * @param {string} value
 * @returns {boolean}
 */
export function isUrl(value) {
  if (!value || typeof value !== "string") return false;
  return URL_PATTERN.test(value.trim());
}

/**
 * Ensures an external link has a valid protocol.
 * Keeps http(s), mailto, tel, and hash/relative paths intact.
 * @param {string} rawUrl
 * @returns {string}
 */
export function normalizeLinkUrl(rawUrl) {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return "#";
  if (/^(https?:\/\/|mailto:|tel:|#|\/)/i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

/**
 * Extracts a Google Drive file ID from common Drive sharing link formats:
 * - https://drive.google.com/file/d/<ID>/view?usp=sharing
 * - https://drive.google.com/open?id=<ID>
 * - https://drive.google.com/uc?export=view&id=<ID>
 * - https://drive.google.com/thumbnail?id=<ID>
 * - https://lh3.googleusercontent.com/d/<ID>
 *
 * @param {string} url
 * @returns {string|null}
 */
export function extractDriveFileId(url) {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();

  // /file/d/<ID> or /d/<ID>
  const pathMatch = trimmed.match(/\/(?:file\/)?d\/([a-zA-Z0-9_-]{10,})/);
  if (pathMatch) return pathMatch[1];

  // ?id=<ID> or &id=<ID>
  if (trimmed.includes("drive.google.com") || trimmed.includes("docs.google.com")) {
    const queryMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
    if (queryMatch) return queryMatch[1];
  }

  return null;
}

/**
 * Returns an ordered list of candidate image URLs to try for a given source URL.
 * Google Drive links get a resilient fallback chain because Drive's /uc endpoint
 * can be rate-limited or blocked in some browsers.
 *
 * @param {string} rawUrl
 * @returns {string[]}
 */
export function getImageCandidates(rawUrl) {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return [];

  const fileId = extractDriveFileId(trimmed);
  if (fileId) {
    return [
      `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`,
      `https://lh3.googleusercontent.com/d/${fileId}`,
      `https://drive.google.com/uc?export=view&id=${fileId}`,
    ];
  }

  return [trimmed];
}

/**
 * Creates an <img> element that automatically steps through fallback candidate
 * URLs if the primary source fails to load.
 *
 * @param {string} rawUrl
 * @param {object} options
 * @param {string} [options.alt]
 * @param {string} [options.className]
 * @param {() => void} [options.onAllFailed]
 * @returns {HTMLImageElement}
 */
export function createResilientImage(rawUrl, { alt = "", className = "", onAllFailed } = {}) {
  const img = document.createElement("img");
  img.alt = alt;
  img.loading = "lazy";
  img.decoding = "async";
  img.referrerPolicy = "no-referrer";
  if (className) img.className = className;

  const candidates = getImageCandidates(rawUrl);
  let index = 0;

  const tryNext = () => {
    if (index < candidates.length) {
      img.src = candidates[index];
      index += 1;
    } else if (typeof onAllFailed === "function") {
      onAllFailed();
    }
  };

  img.addEventListener("error", tryNext);
  tryNext();

  return img;
}

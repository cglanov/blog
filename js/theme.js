/**
 * Dynamic per-page color theming and WCAG contrast helpers.
 */

import { CONFIG } from "./config.js";

/**
 * Normalizes a hex string (with or without '#', 3 or 6 hex digits) into '#RRGGBB'.
 * Returns the configured fallback color if invalid.
 *
 * @param {string} rawColor
 * @returns {string}
 */
export function normalizeHexColor(rawColor) {
  if (!rawColor || typeof rawColor !== "string") {
    return CONFIG.DEFAULT_THEME_COLOR;
  }

  let cleaned = rawColor.trim().replace(/^#/, "");

  // Support 3-digit shorthand like 'f0a' -> 'ff00aa'
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    cleaned = cleaned
      .split("")
      .map((ch) => ch + ch)
      .join("");
  }

  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return CONFIG.DEFAULT_THEME_COLOR;
  }

  return `#${cleaned.toUpperCase()}`;
}

/**
 * Converts '#RRGGBB' into { r, g, b } integers (0-255).
 * @param {string} hex
 */
function hexToRgb(hex) {
  const normalized = normalizeHexColor(hex).slice(1);
  return {
    r: parseInt(normalized.slice(0, 2), 16),
    g: parseInt(normalized.slice(2, 4), 16),
    b: parseInt(normalized.slice(4, 6), 16),
  };
}

/**
 * Computes a darker shade of a hex color for hover states and accents.
 * @param {string} hex
 * @param {number} factor - 0 to 1 (e.g., 0.22 darkens by 22%)
 * @returns {string}
 */
export function darkenHex(hex, factor = 0.2) {
  const { r, g, b } = hexToRgb(hex);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v) => clamp(v).toString(16).padStart(2, "0");
  return `#${toHex(r * (1 - factor))}${toHex(g * (1 - factor))}${toHex(b * (1 - factor))}`;
}

/**
 * Returns '#FFFFFF' or '#18202C' depending on which provides higher WCAG contrast
 * against the given hex background color.
 *
 * @param {string} hex
 * @returns {string}
 */
export function getContrastTextColor(hex) {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const luminance =
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

  return luminance > 0.42 ? "#18202C" : "#FFFFFF";
}

/**
 * Applies a page's theme color to CSS custom properties on :root.
 * @param {string} rawHex
 */
export function applyPageTheme(rawHex) {
  const primary = normalizeHexColor(rawHex);
  const dark = darkenHex(primary, 0.2);
  const onPrimary = getContrastTextColor(primary);
  const { r, g, b } = hexToRgb(primary);

  const root = document.documentElement;
  root.style.setProperty("--theme-primary", primary);
  root.style.setProperty("--theme-primary-dark", dark);
  root.style.setProperty("--theme-on-primary", onPrimary);
  root.style.setProperty("--theme-primary-soft", `rgba(${r}, ${g}, ${b}, 0.08)`);
  root.style.setProperty("--theme-primary-border", `rgba(${r}, ${g}, ${b}, 0.24)`);
}

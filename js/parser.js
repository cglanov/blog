/**
 * Parses a raw 2D grid of spreadsheet cells for a single tab into a structured
 * PageModel object.
 *
 * Expected sheet rows:
 *   Row 1: Title      (Col A label 'Title', banner string in next cell)
 *   Row 2: Subtitle   (Col A or Col B label 'Subtitle', subtitle string in next cell)
 *   Row 3: Paragraph  (Col A label 'Paragraph', body text in next cell)
 *   Row 4: Image      (Col A label 'Image', comma-separated Google Drive / image URLs)
 *   Row 5: Color      (Col A label 'Color', hex theme color)
 *   Row 6: Buttons    (Col A label 'Buttons', comma-separated 'Label : URL' or 'ImageURL : URL')
 */

import { isUrl, normalizeLinkUrl } from "./driveUtils.js";
import { normalizeHexColor } from "./theme.js";

const KNOWN_LABELS = {
  title: "title",
  subtitle: "subtitle",
  paragraph: "paragraph",
  image: "image",
  images: "image",
  color: "color",
  colour: "color",
  buttons: "buttons",
  button: "buttons",
};

const ROW_INDEX_FALLBACK = [
  "title",
  "subtitle",
  "paragraph",
  "image",
  "color",
  "buttons",
];

/**
 * Safely converts a cell value to a trimmed string.
 * @param {unknown} cell
 * @returns {string}
 */
function cellToString(cell) {
  if (cell === null || cell === undefined) return "";
  return String(cell).trim();
}

/**
 * Extracts a key-value pair from a single spreadsheet row.
 * Supports labels in Column A (index 0) as well as Column B (index 1, e.g. Subtitle).
 *
 * @param {Array<unknown>} row
 * @param {number} rowIndex
 * @returns {{ key: string | null, value: string }}
 */
function extractRowField(row, rowIndex) {
  if (!Array.isArray(row) || row.length === 0) {
    return { key: null, value: "" };
  }

  const colA = cellToString(row[0]);
  const colB = cellToString(row[1]);

  // Case 1: Label is in Column A -> value is in Column B (or first non-empty cell after A)
  const labelA = KNOWN_LABELS[colA.toLowerCase()];
  if (labelA) {
    const value = colB || row.slice(2).map(cellToString).find(Boolean) || "";
    return { key: labelA, value };
  }

  // Case 2: Label is in Column B (matches spec note for Row 2 'Subtitle' in col B)
  // -> value is in Column C (or first non-empty cell after B, or Col A if value was placed there)
  const labelB = KNOWN_LABELS[colB.toLowerCase()];
  if (labelB) {
    const valueAfterB = row.slice(2).map(cellToString).find(Boolean) || "";
    return { key: labelB, value: valueAfterB || colA };
  }

  // Case 3: Unlabeled row fallback by positional index (Rows 1..6)
  if (rowIndex < ROW_INDEX_FALLBACK.length) {
    const fallbackKey = ROW_INDEX_FALLBACK[rowIndex];
    const value = colB || colA;
    return { key: fallbackKey, value };
  }

  return { key: null, value: "" };
}

/**
 * Parses a comma-separated list of image URLs from Row 4.
 * @param {string} rawImages
 * @returns {string[]}
 */
export function parseImageUrls(rawImages) {
  if (!rawImages) return [];
  return rawImages
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

/**
 * Parses Row 6 ('Buttons') formatted as comma-separated items:
 *   "Label : https://example.com, https://drive.google.com/... : https://other.com"
 *
 * If the text before ' : ' is a URL, marks `isImageButton: true` so the renderer
 * displays the image as the button label.
 *
 * @param {string} rawButtons
 * @returns {Array<{ label: string, url: string, isImageButton: boolean }>}
 */
export function parseButtons(rawButtons) {
  if (!rawButtons) return [];

  return rawButtons
    .split(",")
    .map((segment) => segment.trim())
    .filter(Boolean)
    .map((entry) => {
      // Primary delimiter specified by the spec: ' : ' (whitespace-colon-whitespace)
      let sepMatch = entry.match(/\s+:\s+/);

      // Forgiving fallback if a single space was omitted before a URL: "Label: https://..."
      if (!sepMatch) {
        sepMatch = entry.match(/:\s+(?=(?:https?:\/\/|\/\/|mailto:|tel:|#|\/))/i);
      }

      if (!sepMatch || sepMatch.index === undefined) {
        return null;
      }

      const labelPart = entry.slice(0, sepMatch.index).trim();
      const urlPart = entry.slice(sepMatch.index + sepMatch[0].length).trim();

      if (!labelPart || !urlPart) return null;

      return {
        label: labelPart,
        url: normalizeLinkUrl(urlPart),
        isImageButton: isUrl(labelPart),
      };
    })
    .filter(Boolean);
}

/**
 * Converts a 2D array of spreadsheet cells into a structured PageModel.
 *
 * @param {string} tabName
 * @param {Array<Array<unknown>>} rows
 * @returns {{
 *   tabName: string,
 *   title: string,
 *   subtitle: string,
 *   paragraph: string,
 *   images: string[],
 *   color: string,
 *   buttons: Array<{ label: string, url: string, isImageButton: boolean }>
 * }}
 */
export function parsePageRows(tabName, rows) {
  const fields = {
    title: "",
    subtitle: "",
    paragraph: "",
    image: "",
    color: "",
    buttons: "",
  };

  (rows || []).forEach((row, index) => {
    const { key, value } = extractRowField(row, index);
    if (key && key in fields && value) {
      fields[key] = value;
    }
  });

  return {
    tabName,
    title: fields.title || tabName,
    subtitle: fields.subtitle,
    paragraph: fields.paragraph,
    images: parseImageUrls(fields.image),
    color: normalizeHexColor(fields.color),
    buttons: parseButtons(fields.buttons),
  };
}

/**
 * Data access layer for Google Sheets.
 * Supports three connection modes so the project works seamlessly on GitHub Pages:
 *   1. Google Apps Script Web App (zero API key, auto-discovers all tabs)
 *   2. Google Sheets API v4 (API key, auto-discovers all tabs)
 *   3. Public GViz endpoint (zero setup beyond sharing sheet publicly)
 */

import { CONFIG } from "./config.js";
import { parsePageRows } from "./parser.js";

/**
 * Mode 1: Fetches all tabs and rows from the deployed Apps Script Web App.
 * Expected JSON format:
 *   { tabs: [{ name: "Home", rows: [[...], ...] }, ...] }
 */
async function fetchViaAppsScript() {
  const response = await fetch(CONFIG.APPS_SCRIPT_URL, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Apps Script request failed (${response.status})`);
  }
  const payload = await response.json();
  if (!payload || !Array.isArray(payload.tabs)) {
    throw new Error("Apps Script returned an unexpected payload format.");
  }

  const tabOrder = [];
  const pages = new Map();

  for (const tab of payload.tabs) {
    if (!tab?.name) continue;
    tabOrder.push(tab.name);
    pages.set(tab.name, parsePageRows(tab.name, tab.rows || []));
  }

  return { tabOrder, pages, source: "apps-script" };
}

/**
 * Mode 2: Fetches tab metadata and cell values using Google Sheets API v4.
 */
async function fetchViaSheetsApi() {
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    CONFIG.SPREADSHEET_ID
  )}`;
  const key = encodeURIComponent(CONFIG.GOOGLE_API_KEY);

  // Step 1: Discover all tab names automatically
  const metaRes = await fetch(`${base}?fields=sheets.properties.title&key=${key}`);
  if (!metaRes.ok) {
    throw new Error(`Google Sheets API metadata error (${metaRes.status})`);
  }
  const metaJson = await metaRes.json();
  const tabOrder = (metaJson.sheets || [])
    .map((s) => s.properties?.title)
    .filter(Boolean);

  if (tabOrder.length === 0) {
    throw new Error("No tabs found in the spreadsheet.");
  }

  // Step 2: Batch-fetch rows A1:F20 from every tab in a single request
  const rangesQuery = tabOrder
    .map((name) => `ranges=${encodeURIComponent(`'${name.replace(/'/g, "''")}'!A1:F20`)}`)
    .join("&");

  const valuesRes = await fetch(`${base}/values:batchGet?${rangesQuery}&key=${key}`);
  if (!valuesRes.ok) {
    throw new Error(`Google Sheets API values error (${valuesRes.status})`);
  }
  const valuesJson = await valuesRes.json();

  const pages = new Map();
  (valuesJson.valueRanges || []).forEach((rangeObj, idx) => {
    const tabName = tabOrder[idx];
    pages.set(tabName, parsePageRows(tabName, rangeObj.values || []));
  });

  return { tabOrder, pages, source: "sheets-api" };
}

/**
 * Parses Google's JSONP-wrapped GViz response into a 2D array of raw cell values.
 * @param {string} text
 * @returns {Array<Array<string>>}
 */
function parseGvizResponse(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("Invalid GViz response payload.");
  }

  const json = JSON.parse(text.slice(start, end + 1));
  if (json.status === "error") {
    const msg = json.errors?.[0]?.detailed_message || "GViz query error";
    throw new Error(msg);
  }

  const rows = json.table?.rows || [];
  return rows.map((row) =>
    (row.c || []).map((cell) => {
      if (!cell || cell.v === null || cell.v === undefined) return "";
      return cell.f !== undefined && cell.f !== null ? String(cell.f) : String(cell.v);
    })
  );
}

/**
 * Fetches a single tab via Google's public GViz endpoint.
 * Uses `headers=0` so Row 1 ('Title') is never swallowed as a column header.
 *
 * @param {string} tabName
 * @returns {Promise<Array<Array<string>>>}
 */
async function fetchSingleGvizTab(tabName) {
  const url =
    `https://docs.google.com/spreadsheets/d/${encodeURIComponent(CONFIG.SPREADSHEET_ID)}` +
    `/gviz/tq?tqx=out:json&headers=0&sheet=${encodeURIComponent(tabName)}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Could not load tab "${tabName}" (${res.status})`);
  }

  const text = await res.text();
  return parseGvizResponse(text);
}

/**
 * Mode 3: Public zero-key GViz loader using configured tab names.
 */
async function fetchViaPublicGviz() {
  const candidateTabs = Array.from(
    new Set([CONFIG.HOME_TAB_NAME, ...(CONFIG.FALLBACK_TAB_NAMES || [])])
  ).filter(Boolean);

  const results = await Promise.allSettled(
    candidateTabs.map(async (tabName) => {
      const rows = await fetchSingleGvizTab(tabName);
      return { tabName, page: parsePageRows(tabName, rows) };
    })
  );

  const tabOrder = [];
  const pages = new Map();

  for (const result of results) {
    if (result.status === "fulfilled") {
      tabOrder.push(result.value.tabName);
      pages.set(result.value.tabName, result.value.page);
    }
  }

  if (tabOrder.length === 0) {
    throw new Error(
      "Could not read the spreadsheet. Ensure it is shared as 'Anyone with the link can view'."
    );
  }

  return { tabOrder, pages, source: "gviz" };
}

/**
 * Loads all spreadsheet tabs and returns structured page models.
 * Automatically selects the best configured transport.
 *
 * @returns {Promise<{
 *   tabOrder: string[],
 *   pages: Map<string, ReturnType<typeof parsePageRows>>,
 *   source: string
 * }>}
 */
export async function loadSpreadsheetData() {
  if (CONFIG.APPS_SCRIPT_URL && CONFIG.APPS_SCRIPT_URL.trim()) {
    return fetchViaAppsScript();
  }

  if (CONFIG.GOOGLE_API_KEY && CONFIG.GOOGLE_API_KEY.trim()) {
    return fetchViaSheetsApi();
  }

  return fetchViaPublicGviz();
}

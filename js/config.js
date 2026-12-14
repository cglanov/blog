/**
 * Central application configuration.
 * Edit values here to point to another spreadsheet, adjust slideshow timing,
 * or enable automatic tab discovery via Apps Script / Google Sheets API v4.
 */
export const CONFIG = {
  // Extracted from:
  // https://docs.google.com/spreadsheets/d/1mNu0v4yveQIfNb1xfLGJtHfjKe7K1EzUxDIUY2RqzpI/edit?gid=60585092#gid=60585092
  SPREADSHEET_ID: "1mNu0v4yveQIfNb1xfLGJtHfjKe7K1EzUxDIUY2RqzpI",
  HOME_TAB_NAME: "Home",
  HOME_GID: "60585092",

  /**
   * OPTION 1 (Recommended — Zero API Key, Auto-Discovers All Tabs):
   * Deploy apps-script/Code.gs from your spreadsheet (Extensions -> Apps Script)
   * as a Web App ("Anyone" access) and paste the Web App URL below.
   */
  APPS_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbwgKdD3s2CqTtwobl5dhIDbVj-5UhSQid4N2v2Z3YgY4aOqWpY-jFKt3vDbRn6T3sAR/exec",

  /**
   * OPTION 2 (Official Google Sheets API v4 — Auto-Discovers All Tabs):
   * Paste a Google Cloud API key (restricted to your GitHub Pages domain)
   * with the Google Sheets API enabled.
   */
  GOOGLE_API_KEY: "",

  /**
   * OPTION 3 (Zero-Setup Fallback — Public GViz API):
   * When neither APPS_SCRIPT_URL nor GOOGLE_API_KEY is set, the app fetches
   * directly from the public Google Visualization endpoint (requires the sheet
   * to be shared as "Anyone with the link can view").
   * Because Google's public GViz endpoint does not list tab names automatically,
   * add your additional spreadsheet tab names to this array as needed.
   */
  FALLBACK_TAB_NAMES: ["Home"],

  // Slideshow transition timing (in milliseconds) when Row 4 has multiple images
  SLIDESHOW_INTERVAL_MS: 5000,

  // Default accent color if Row 5 ('Color') is blank or invalid
  DEFAULT_THEME_COLOR: "#2B5B84",
};

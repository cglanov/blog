/**
 * Application entry point and state coordinator.
 * Connects the spreadsheet service, left-side tab navigation,
 * hash router, and page renderer.
 */

import { CONFIG } from "./config.js";
import { getDemoData } from "./demoData.js";
import { renderLeftTabs } from "./navTabs.js";
import { renderPage } from "./pageRenderer.js";
import { getTabFromHash, onRouteChange, setTabHash } from "./router.js";
import { loadSpreadsheetData } from "./sheetsService.js";

const tabNavEl = document.getElementById("tab-nav");
const pageContentEl = document.getElementById("page-content");
const statusBannerEl = document.getElementById("status-banner");

const state = {
  tabOrder: [],
  pages: new Map(),
  homeTabName: CONFIG.HOME_TAB_NAME,
  currentTabName: CONFIG.HOME_TAB_NAME,
};

/**
 * Displays an informational or error banner above the page card.
 */
function showBanner(html, { isError = false } = {}) {
  statusBannerEl.innerHTML = html;
  statusBannerEl.classList.toggle("is-error", isError);
  statusBannerEl.classList.remove("hidden");
}

function hideBanner() {
  statusBannerEl.classList.add("hidden");
  statusBannerEl.innerHTML = "";
}

/**
 * Resolves a requested tab name case-insensitively against loaded spreadsheet tabs.
 * Falls back to the Home tab if the requested name does not exist.
 */
function resolveTabName(requestedName) {
  if (!requestedName) return state.homeTabName;
  const match = state.tabOrder.find(
    (name) => name.toLowerCase() === requestedName.toLowerCase()
  );
  return match || state.homeTabName;
}

/**
 * Switches the active page view, updates left-side tabs, and syncs the URL hash.
 */
function navigateToTab(tabName, { updateHash = true } = {}) {
  const resolved = resolveTabName(tabName);
  const pageData = state.pages.get(resolved);
  if (!pageData) return;

  state.currentTabName = resolved;

  if (updateHash) {
    setTabHash(resolved);
  }

  renderLeftTabs(tabNavEl, {
    tabOrder: state.tabOrder,
    pages: state.pages,
    currentTabName: state.currentTabName,
    homeTabName: state.homeTabName,
    onSelectTab: (nextTab) => navigateToTab(nextTab, { updateHash: true }),
  });

  renderPage(pageContentEl, pageData);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/**
 * Initializes the application on load.
 */
async function init() {
  const params = new URLSearchParams(window.location.search);
  const useDemo = params.get("demo") === "true";

  try {
    const dataset = useDemo ? getDemoData() : await loadSpreadsheetData();

    state.tabOrder = dataset.tabOrder;
    state.pages = dataset.pages;

    // Match 'Home' case-insensitively, or default to the first tab found
    const matchedHome = state.tabOrder.find(
      (name) => name.toLowerCase() === CONFIG.HOME_TAB_NAME.toLowerCase()
    );
    state.homeTabName = matchedHome || state.tabOrder[0];

    if (useDemo) {
      showBanner(
        `Previewing built-in demo data. <a href="${window.location.pathname}">Return to live Google Sheet</a>.`
      );
    } else if (dataset.source === "gviz" && state.tabOrder.length <= 1) {
      // Helpful non-intrusive hint when only 'Home' was loaded via GViz
      console.info(
        "[Site] Loaded Home via public GViz mode. To auto-discover all spreadsheet tabs, deploy apps-script/Code.gs and set APPS_SCRIPT_URL in js/config.js (or list tab names in FALLBACK_TAB_NAMES)."
      );
      hideBanner();
    } else {
      hideBanner();
    }

    const initialTab = resolveTabName(getTabFromHash());
    navigateToTab(initialTab, { updateHash: false });

    onRouteChange((hashTab) => {
      const target = resolveTabName(hashTab);
      if (target !== state.currentTabName) {
        navigateToTab(target, { updateHash: false });
      }
    });
  } catch (error) {
    console.error("Failed to load spreadsheet data:", error);

    showBanner(
      `<strong>Could not load the Google Spreadsheet.</strong> ${error.message} ` +
        `Make sure the sheet is shared as <em>Anyone with the link can view</em> (or configure <code>APPS_SCRIPT_URL</code> in <code>js/config.js</code>). ` +
        `<a href="?demo=true">Preview with demo data</a>.`,
      { isError: true }
    );

    pageContentEl.innerHTML = `
      <header class="page-banner">
        <h1 class="page-title">Spreadsheet Connection Needed</h1>
        <p class="page-subtitle">Verify sharing settings or Apps Script configuration in js/config.js.</p>
      </header>
      <div class="page-body">
        <div class="page-paragraph">
          <p>See <strong>README.md</strong> for the 2-minute setup instructions to connect your Google Spreadsheet to GitHub Pages.</p>
        </div>
      </div>
    `;
  }
}

init();

/**
 * Left-side color-coded tab navigation renderer.
 *
 * Behavior:
 * - On the 'Home' page: displays all other spreadsheet tabs as color-coded buttons.
 * - On any other tab page: keeps all tabs visible in the same positions, except the
 *   button representing the current page is replaced in-place by the 'Home' tab button.
 */

import { getContrastTextColor, normalizeHexColor } from "./theme.js";

/**
 * Computes the ordered list of tab names that should appear in the left rail
 * for the currently viewed page.
 *
 * @param {string[]} allTabNames
 * @param {string} currentTabName
 * @param {string} homeTabName
 * @returns {string[]}
 */
export function computeVisibleTabs(allTabNames, currentTabName, homeTabName) {
  const homeLower = homeTabName.toLowerCase();
  const currentLower = currentTabName.toLowerCase();

  const nonHomeTabs = allTabNames.filter(
    (name) => name.toLowerCase() !== homeLower
  );

  // On Home, display every non-Home tab
  if (currentLower === homeLower) {
    return nonHomeTabs;
  }

  // On any other tab, replace that tab's slot with the Home tab button
  return nonHomeTabs.map((name) =>
    name.toLowerCase() === currentLower ? homeTabName : name
  );
}

/**
 * Renders the color-coded left-side tab buttons into the given nav container.
 *
 * @param {HTMLElement} navContainer
 * @param {object} params
 * @param {string[]} params.tabOrder
 * @param {Map<string, { color: string }>} params.pages
 * @param {string} params.currentTabName
 * @param {string} params.homeTabName
 * @param {(tabName: string) => void} params.onSelectTab
 */
export function renderLeftTabs(
  navContainer,
  { tabOrder, pages, currentTabName, homeTabName, onSelectTab }
) {
  navContainer.innerHTML = "";

  const visibleTabs = computeVisibleTabs(tabOrder, currentTabName, homeTabName);
  const fragment = document.createDocumentFragment();

  visibleTabs.forEach((tabName) => {
    const pageData = pages.get(tabName);
    const tabColor = normalizeHexColor(pageData?.color);
    const textColor = getContrastTextColor(tabColor);
    const isHome = tabName.toLowerCase() === homeTabName.toLowerCase();

    const button = document.createElement("button");
    button.type = "button";
    button.className = isHome ? "tab-button tab-button--home" : "tab-button";
    button.textContent = tabName;
    button.style.setProperty("--tab-color", tabColor);
    button.style.setProperty("--tab-text", textColor);
    button.setAttribute("aria-label", `Go to ${tabName}`);

    button.addEventListener("click", () => onSelectTab(tabName));
    fragment.appendChild(button);
  });

  navContainer.appendChild(fragment);
}

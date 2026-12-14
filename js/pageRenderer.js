/**
 * Renders a single PageModel (Title, Subtitle, Paragraph, Image slideshow, Buttons)
 * into the main content container and manages slideshow teardown between views.
 */

import { createResilientImage } from "./driveUtils.js";
import { createSlideshow } from "./slideshow.js";
import { applyPageTheme } from "./theme.js";

let activeSlideshow = null;

/**
 * Splits a multi-line paragraph string into clean <p> elements.
 * @param {string} text
 * @returns {HTMLElement}
 */
function buildParagraphBlock(text) {
  const wrapper = document.createElement("div");
  wrapper.className = "page-paragraph";

  const chunks = text
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  chunks.forEach((chunk) => {
    const p = document.createElement("p");
    p.textContent = chunk;
    wrapper.appendChild(p);
  });

  return wrapper;
}

/**
 * Builds the Row 6 buttons section (supporting both text-labeled and image-labeled buttons).
 *
 * @param {Array<{ label: string, url: string, isImageButton: boolean }>} buttons
 * @returns {HTMLElement}
 */
function buildButtonsSection(buttons) {
  const section = document.createElement("div");
  section.className = "buttons-section";

  buttons.forEach(({ label, url, isImageButton }) => {
    const anchor = document.createElement("a");
    anchor.href = url;

    // Open external URLs safely in a new tab
    if (/^https?:\/\//i.test(url)) {
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
    }

    if (isImageButton) {
      anchor.className = "action-button action-button--image";
      anchor.setAttribute("aria-label", `Open ${url}`);

      const img = createResilientImage(label, {
        alt: "Button link",
        onAllFailed: () => {
          anchor.classList.remove("action-button--image");
          anchor.textContent = url;
        },
      });
      anchor.appendChild(img);
    } else {
      anchor.className = "action-button";
      anchor.textContent = label;
    }

    section.appendChild(anchor);
  });

  return section;
}

/**
 * Renders the provided page data into `container` and applies its color theme.
 *
 * @param {HTMLElement} container
 * @param {ReturnType<import('./parser.js').parsePageRows>} pageData
 */
export function renderPage(container, pageData) {
  // Clean up any running slideshow interval from the previously viewed tab
  if (activeSlideshow) {
    activeSlideshow.destroy();
    activeSlideshow = null;
  }

  applyPageTheme(pageData.color);
  document.title = pageData.title || pageData.tabName;

  container.innerHTML = "";
  container.classList.remove("page-fade-in");
  // Trigger reflow so the subtle fade-in replays on tab change
  void container.offsetWidth;
  container.classList.add("page-fade-in");

  // Header Banner (Row 1: Title, Row 2: Subtitle)
  const header = document.createElement("header");
  header.className = "page-banner";

  const titleEl = document.createElement("h1");
  titleEl.className = "page-title";
  titleEl.textContent = pageData.title || pageData.tabName;
  header.appendChild(titleEl);

  if (pageData.subtitle) {
    const subtitleEl = document.createElement("p");
    subtitleEl.className = "page-subtitle";
    subtitleEl.textContent = pageData.subtitle;
    header.appendChild(subtitleEl);
  }

  container.appendChild(header);

  // Body (Row 3: Paragraph, Row 4: Image(s), Row 6: Buttons)
  const body = document.createElement("div");
  body.className = "page-body";

  if (pageData.images && pageData.images.length > 0) {
    const mediaSection = document.createElement("section");
    mediaSection.className = "media-section";
    activeSlideshow = createSlideshow(pageData.images, pageData.title);
    mediaSection.appendChild(activeSlideshow.element);
    body.appendChild(mediaSection);
  }

  if (pageData.paragraph) {
    body.appendChild(buildParagraphBlock(pageData.paragraph));
  }

  if (pageData.buttons && pageData.buttons.length > 0) {
    body.appendChild(buildButtonsSection(pageData.buttons));
  }

  container.appendChild(body);
}

/**
 * Crossfading image showcase component.
 * Displays a single image cleanly, or smoothly crossfades through multiple
 * comma-separated images with interactive indicators and lifecycle cleanup.
 */

import { CONFIG } from "./config.js";
import { createResilientImage } from "./driveUtils.js";

/**
 * Builds a slideshow/image viewer DOM element and returns a controller with `.destroy()`.
 *
 * @param {string[]} imageUrls
 * @param {string} pageTitle
 * @returns {{ element: HTMLElement, destroy: () => void }}
 */
export function createSlideshow(imageUrls, pageTitle = "") {
  const container = document.createElement("div");
  container.className = "slideshow-container";

  const slides = [];
  const dots = [];
  let currentIndex = 0;
  let timerId = null;

  imageUrls.forEach((url, index) => {
    const figure = document.createElement("figure");
    figure.className = index === 0 ? "slideshow-slide is-active" : "slideshow-slide";

    const img = createResilientImage(url, {
      alt: `${pageTitle} image ${index + 1}`,
      onAllFailed: () => {
        figure.innerHTML = "";
        const fallback = document.createElement("div");
        fallback.className = "image-error-placeholder";
        fallback.textContent =
          "Image could not be loaded. Make sure the Google Drive file is shared publicly.";
        figure.appendChild(fallback);
      },
    });

    figure.appendChild(img);
    container.appendChild(figure);
    slides.push(figure);
  });

  const goTo = (nextIndex) => {
    if (slides.length <= 1) return;
    const wrapped = (nextIndex + slides.length) % slides.length;

    slides[currentIndex].classList.remove("is-active");
    if (dots[currentIndex]) {
      dots[currentIndex].classList.remove("is-active");
      dots[currentIndex].setAttribute("aria-current", "false");
    }

    currentIndex = wrapped;

    slides[currentIndex].classList.add("is-active");
    if (dots[currentIndex]) {
      dots[currentIndex].classList.add("is-active");
      dots[currentIndex].setAttribute("aria-current", "true");
    }
  };

  const stopTimer = () => {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  };

  const startTimer = () => {
    stopTimer();
    if (slides.length > 1) {
      timerId = window.setInterval(() => {
        goTo(currentIndex + 1);
      }, CONFIG.SLIDESHOW_INTERVAL_MS);
    }
  };

  if (slides.length > 1) {
    // Previous / Next arrows
    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "slideshow-arrow slideshow-arrow--prev";
    prevBtn.setAttribute("aria-label", "Previous image");
    prevBtn.innerHTML = "&#8249;";
    prevBtn.addEventListener("click", () => {
      goTo(currentIndex - 1);
      startTimer();
    });

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "slideshow-arrow slideshow-arrow--next";
    nextBtn.setAttribute("aria-label", "Next image");
    nextBtn.innerHTML = "&#8250;";
    nextBtn.addEventListener("click", () => {
      goTo(currentIndex + 1);
      startTimer();
    });

    container.append(prevBtn, nextBtn);

    // Pagination dots
    const controls = document.createElement("div");
    controls.className = "slideshow-controls";
    controls.setAttribute("role", "tablist");
    controls.setAttribute("aria-label", "Slideshow navigation");

    slides.forEach((_, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = index === 0 ? "slideshow-dot is-active" : "slideshow-dot";
      dot.setAttribute("aria-label", `Show image ${index + 1}`);
      dot.setAttribute("aria-current", index === 0 ? "true" : "false");
      dot.addEventListener("click", () => {
        goTo(index);
        startTimer();
      });
      controls.appendChild(dot);
      dots.push(dot);
    });

    container.appendChild(controls);

    // Pause automatic cycling while the pointer hovers over the slideshow
    container.addEventListener("mouseenter", stopTimer);
    container.addEventListener("mouseleave", startTimer);

    startTimer();
  }

  return {
    element: container,
    destroy: stopTimer,
  };
}

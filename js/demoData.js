/**
 * Optional local preview dataset activated via `?demo=true` in the URL.
 * Useful for testing tab transitions, crossfade slideshows, color themes,
 * and text/image buttons before connecting a live spreadsheet.
 */

import { parsePageRows } from "./parser.js";

const RAW_DEMO_TABS = [
  {
    name: "Home",
    rows: [
      ["Title", "Welcome to the Modular Hub"],
      ["Subtitle", "Live-synced directly from Google Sheets"],
      [
        "Paragraph",
        "Every page on this site is generated from a tab in your Google Spreadsheet. Update titles, colors, images, or buttons in the sheet and refresh the page to see your changes live.\n\nClick any color-coded tab along the left edge to explore other pages — notice how the tab you click is replaced by a Home button.",
      ],
      [
        "Image",
        "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1400&q=80, https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1400&q=80",
      ],
      ["Color", "#2B5B84"],
      [
        "Buttons",
        "Open Source Sheet : https://docs.google.com/spreadsheets/d/1mNu0v4yveQIfNb1xfLGJtHfjKe7K1EzUxDIUY2RqzpI/edit?gid=60585092#gid=60585092, GitHub Pages Docs : https://pages.github.com",
      ],
    ],
  },
  {
    name: "Projects",
    rows: [
      ["Title", "Featured Projects"],
      ["Subtitle", "Modular components built for easy expansion"],
      [
        "Paragraph",
        "Each page pulls its own hexadecimal color theme from Row 5, automatically computing accessible text contrast, tinted surfaces, and matching button styles.",
      ],
      [
        "Image",
        "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1400&q=80",
      ],
      ["Color", "#2E7D6B"],
      ["Buttons", "Explore GitHub : https://github.com"],
    ],
  },
  {
    name: "Gallery",
    rows: [
      ["Title", "Visual Gallery"],
      ["Subtitle", "Automatic crossfading slideshow for comma-separated image links"],
      [
        "Paragraph",
        "When Row 4 contains multiple image URLs separated by commas, the slideshow module smoothly crossfades between them and pauses whenever you hover over the frame.",
      ],
      [
        "Image",
        "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=80, https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1400&q=80, https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1400&q=80",
      ],
      ["Color", "#B85C38"],
      ["Buttons", "Photography Inspiration : https://unsplash.com"],
    ],
  },
  {
    name: "Contact",
    rows: [
      ["Title", "Get in Touch"],
      ["Subtitle", "Text buttons and image-labeled buttons supported out of the box"],
      [
        "Paragraph",
        "Row 6 supports both standard text buttons ('Label : URL') and image-labeled buttons ('ImageURL : URL'). If the part before ' : ' is a URL, it renders as a clickable image button.",
      ],
      ["Image", ""],
      ["Color", "#6B4C9A"],
      [
        "Buttons",
        "https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png : https://github.com, Send an Email : mailto:hello@example.com",
      ],
    ],
  },
];

export function getDemoData() {
  const tabOrder = [];
  const pages = new Map();

  RAW_DEMO_TABS.forEach(({ name, rows }) => {
    tabOrder.push(name);
    pages.set(name, parsePageRows(name, rows));
  });

  return { tabOrder, pages, source: "demo" };
}

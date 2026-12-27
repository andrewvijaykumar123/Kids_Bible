import type { Page } from "@playwright/test";

export interface DeviceProfile {
  name: string;
  width: number;
  height: number;
  touch: boolean;
  userAgent?: string;
}

export const TV_USER_AGENT_STRING =
  "Mozilla/5.0 (SMART-TV; Linux; Tizen 6.5) AppleWebKit/537.36 (KHTML, like Gecko) 85.0.4183.93/6.5 TV Safari/537.36";

export const DEVICES: DeviceProfile[] = [
  { name: "phone-tiny", width: 320, height: 568, touch: true },
  { name: "fold-cover", width: 344, height: 882, touch: true },
  { name: "fold-open", width: 884, height: 1104, touch: true },
  { name: "phone-small", width: 360, height: 780, touch: true },
  { name: "phone", width: 390, height: 844, touch: true },
  { name: "phone-landscape", width: 844, height: 390, touch: true },
  { name: "tablet", width: 768, height: 1024, touch: true },
  { name: "tablet-landscape", width: 1024, height: 768, touch: true },
  { name: "tablet-pro-landscape", width: 1376, height: 1032, touch: true },
  { name: "ultrawide", width: 3440, height: 1440, touch: false },
  { name: "tv-540p", width: 960, height: 540, touch: false, userAgent: TV_USER_AGENT_STRING },
  { name: "laptop", width: 1366, height: 768, touch: false },
  { name: "desktop", width: 1920, height: 1080, touch: false },
  { name: "tv-1080p", width: 1920, height: 1080, touch: false, userAgent: TV_USER_AGENT_STRING },
  { name: "tv-720p", width: 1280, height: 720, touch: false, userAgent: TV_USER_AGENT_STRING },
  { name: "tv-4k", width: 3840, height: 2160, touch: false, userAgent: TV_USER_AGENT_STRING },
];

/** Returns human-readable problems found on the current page. An empty list means the page is healthy. */
export async function auditPage(page: Page, touch: boolean): Promise<string[]> {
  return page.evaluate((isTouch) => {
    const issues: string[] = [];
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth + 1) issues.push(`sideways scroll ${root.scrollWidth}>${root.clientWidth}`);

    const visible = (el: Element) => {
      const style = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      return style.visibility !== "hidden" && style.display !== "none" && box.width > 0 && box.height > 0;
    };
    const name = (el: Element) => `${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]}`;
    const skip = ".sr-only, .skip-link, [aria-hidden='true'], nextjs-portal, details:not([open]) > :not(summary)";

    const controls = [...document.querySelectorAll<HTMLElement>("a[href], button, select, input:not([type='hidden']), [role='button']")].filter(
      (el) => visible(el) && !el.closest(skip) && !el.matches(".glossary-word") && !(el.tagName === "INPUT" && el.closest("label")),
    );

    if (isTouch) {
      const small = controls.filter((el) => {
        const box = el.getBoundingClientRect();
        return (box.width < 40 || box.height < 40) && getComputedStyle(el).display !== "inline";
      });
      const zooms = controls.filter((el) => /^(?:INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && !/^(?:checkbox|radio)$/.test((el as HTMLInputElement).type) && parseFloat(getComputedStyle(el).fontSize) < 16);
      if (zooms.length) issues.push(`iPhone zooms in on: ${[...new Set(zooms.map(name))].slice(0, 5).join(", ")}`);
      if (small.length) issues.push(`small touch targets: ${[...new Set(small.map(name))].slice(0, 5).join(", ")}`);
    }

    const covered: string[] = [];
    for (const el of controls.slice(0, 90)) {
      if (el.closest("header.app-header, .bottom-nav, .desktop-rail, .site-header, .seed-root")) continue;
      // Instant, or a page still gliding under smooth scrolling is measured mid-way.
      el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      const box = el.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) continue;
      const x = Math.min(Math.max(box.left + box.width / 2, 1), innerWidth - 1);
      const y = Math.min(Math.max(box.top + box.height / 2, 1), innerHeight - 1);
      const top = document.elementFromPoint(x, y);
      if (top && top !== el && !el.contains(top) && !top.contains(el) && getComputedStyle(top).position !== "static") {
        covered.push(`${name(el)} under ${name(top)}`);
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    if (covered.length) issues.push(`controls covered: ${[...new Set(covered)].slice(0, 4).join(", ")}`);

    // React streams a page into a hidden holder before showing it, so count only headings outside hidden content.
    const headings = [...document.querySelectorAll("h1")].filter((heading) => !heading.closest("[hidden]")).length;
    if (headings !== 1) issues.push(`expected one h1, found ${headings}`);
    return issues;
  }, touch);
}

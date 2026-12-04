import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import Image from "@11ty/eleventy-img";
import site from "../_data/site.json" with { type: "json" };

// Front matter may use Bootstrap Icons names (`bi-github`); map the few that differ.
const ICON_ALIASES = { xbox: "journal-text", scholar: "mortarboard", website: "globe2", external: "box-arrow-up-right" };
const KIND_ORDER = ["journal", "conference", "workshop", "thesis", "preprint", "other"];
const KIND_NAME = { journal: "Journal", conference: "Conference", workshop: "Workshop", thesis: "Thesis", preprint: "Preprint", other: "Other" };
// Status written at the end of `venue`, e.g. "... (accepted)": shown as its own tag on the publications page.
const STATUS = /\s*\((accepted|submitted|under review|in press|to appear)\)\s*$/i;

// Sitemap <lastmod>: the day of the last commit that touched the page's sources, never its `date`
// (the publication date of a paper, which can be in the future). A project page counts its whole folder
// (figures, PDFs); `sitemap_sources` in front matter adds the data files a page is built from.
// Uncommitted pages get today. CI checks out the full history (fetch-depth: 0), and fails if git does
// (it once refused the checkout of the container job), rather than publish wrong dates.
function lastModified(inputPath, extra) {
  const file = path.normalize(inputPath);
  const inFolder = path.basename(file).startsWith("index.") && path.dirname(file) !== "content";
  const paths = [inFolder ? path.dirname(file) : file, ...(extra || [])];
  try {
    const day = execFileSync("git", ["log", "-1", "--format=%cs", "--", ...paths], { encoding: "utf8" }).trim();
    if (day) return day;
  } catch (error) {
    if (process.env.GITHUB_ACTIONS) throw new Error(`lastModified: git log failed for ${paths.join(" ")}`, { cause: error });
  }
  return new Date().toISOString().slice(0, 10);
}

const icons = new Map();
function icon(name) {
  if (!name) return "";
  const file = ICON_ALIASES[name.replace(/^bi-/, "")] ?? name.replace(/^bi-/, "");
  if (!icons.has(file)) {
    const svg = fs.readFileSync(`_includes/icons/${file}.svg`, "utf8")
      .replace(/\s(width|height|class|fill|role)="[^"]*"/g, "")
      .replace("<svg", '<svg class="icon" fill="currentColor" aria-hidden="true" focusable="false"')
      .replace(/\s*\n\s*/g, "");
    icons.set(file, svg);
  }
  return icons.get(file);
}

// Display math, \( \), \[ \], or inline $..$ in the rendered page.
function hasMath(html) {
  return /\$\$[\s\S]+?\$\$|\\\(|\\\[|\$[^$\s<][^$<\n]*?\$/.test(html || "");
}

// "/css/style.css" -> "/css/style.css?v=<hash of the file in public/>": the URL changes when the file
// does, so browsers (Safari keeps old copies longest) never pair a new page with an old stylesheet.
function versioned(path) {
  const hash = createHash("sha256").update(fs.readFileSync(`public${path}`)).digest("hex").slice(0, 10);
  return `${path}?v=${hash}`;
}

function absoluteUrl(path) {
  return new URL(path || "/", site.url).href;
}

// Link preview image: a 1200x630 crop, or 600x600 with "square". `src` is a path from content/.
async function ogImage(src, shape) {
  const [width, height] = shape === "square" ? [600, 600] : [1200, 630];
  const stats = await Image(`content/${src}`, {
    widths: [width],
    formats: ["jpeg"],
    outputDir: `${process.env.SITE_OUTPUT || "_site"}/img/`,
    urlPath: "/img/",
    filenameFormat: (id, _src, width, format) => `og-${id}-${width}.${format}`,
    transform: (sharp) => sharp.resize({ width, height, fit: "cover", position: "attention" }),
  });
  return absoluteUrl(stats.jpeg[0].url);
}

// Visible publications grouped by year, newest first; in a year, journals first. Each one gets
// `kindLabel` (Journal, Conference, ...), `status` (Accepted, Under review, ... or none) and
// `venueName` (the venue without that status).
function publicationList(pubs) {
  const visible = pubs.filter((p) => !p.hidden);
  const years = [...new Set(visible.map((p) => p.year))].sort((a, b) => b - a);
  return years.map((year) => {
    const items = visible
      .filter((p) => p.year === year)
      .sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || b.date.localeCompare(a.date))
      .map((p) => {
        const status = p.venue.match(STATUS)?.[1].toLowerCase();
        return {
          ...p,
          kindLabel: KIND_NAME[p.kind] ?? KIND_NAME.other,
          status: status && status[0].toUpperCase() + status.slice(1),
          venueName: p.venue.replace(STATUS, ""),
        };
      });
    return { year, items };
  });
}

function findPublication(pubs, key) {
  const pub = pubs.find((p) => p.key === key);
  if (key && !pub) throw new Error(`bibkey "${key}" is not in _data/publications.bib`);
  return pub;
}

// Nested list of the h2/h3 headings (with ids) in a rendered post.
function toc(html) {
  const headings = [...(html || "").matchAll(/<h([23]) id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/g)];
  if (headings.length < 2) return "";
  let out = "<ol>";
  let level = 2;
  for (const [, l, id, text] of headings) {
    const n = Number(l);
    if (n > level) out += "<ol>";
    else if (n < level) out += "</li></ol></li>";
    else if (out !== "<ol>") out += "</li>";
    out += `<li><a href="#${id}">${text.replace(/<[^>]+>/g, "")}</a>`;
    level = n;
  }
  return out + (level === 3 ? "</li></ol>" : "") + "</li></ol>";
}

export default function (eleventyConfig) {
  eleventyConfig.addFilter("icon", icon);
  eleventyConfig.addFilter("hasMath", hasMath);
  eleventyConfig.addFilter("absoluteUrl", absoluteUrl);
  eleventyConfig.addFilter("versioned", versioned);
  eleventyConfig.addAsyncFilter("ogImage", ogImage);
  eleventyConfig.addFilter("publicationList", publicationList);
  eleventyConfig.addFilter("findPublication", findPublication);
  eleventyConfig.addFilter("toc", toc);
  eleventyConfig.addFilter("isExternal", (url) => /^[a-z]+:/i.test(url || ""));
  // A file name in front matter links to the file in the project folder.
  eleventyConfig.addFilter("projectLink", (url, slug) => (/^([a-z]+:|\/)/i.test(url) ? url : `/${slug}/${url}`));
  // /old/page -> /old/page.html (GitHub Pages serves it without .html), /old/dir/ -> /old/dir/index.html
  eleventyConfig.addFilter("redirectPath", (from) => (from.endsWith("/") ? `${from}index.html` : `${from}.html`));
  eleventyConfig.addFilter("lastModified", lastModified);
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));
}

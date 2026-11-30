import dns from "dns/promises";
import net from "net";
import puppeteer from "puppeteer";
import { JSDOM, VirtualConsole } from "jsdom";
import { Readability } from "@mozilla/readability";
import { extractPDFText } from "./fileServices";
import { normalizeUrl } from "../helper";

// ---------------------------------------------------------------------------
// Link scraping
//
// 1. Fetch the page's HTML directly (about a second, no browser).
// 2. Pull out the real article with Mozilla Readability (the engine behind
//    Firefox Reader View), which drops menus, footers and ads.
// 3. Only if that finds too little text (JavaScript-built pages, bot blocks),
//    render the page in headless Chrome and run the same extraction.
// 4. If the text is still thin, fail with a clear message instead of saving an
//    empty note.
// ---------------------------------------------------------------------------

const MIN_CHARS = 300; // below this the note would have nothing to answer from
const MAX_CHARS = 200_000;
const MAX_BYTES = 10 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 5;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

// An error whose message is safe to show to the user
export class LinkError extends Error {
  // fatal errors skip the browser fallback (it would fail the same way)
  fatal: boolean;

  constructor(message: string, fatal = false) {
    super(message);
    this.name = "LinkError";
    this.fatal = fatal;
  }
}

type Extracted = { title: string; published: string; text: string };

// ----- Safety: never let a user-supplied link reach private networks -------

const isPrivateIp = (ip: string): boolean => {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) || // carrier-grade NAT
      (a === 169 && b === 254) || // link-local, cloud metadata
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }

  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v === "::1" || v === "::") return true;
    if (v.startsWith("::ffff:")) {
      const mapped = v.slice(7);
      return mapped.includes(":") ? true : isPrivateIp(mapped);
    }
    return (
      v.startsWith("fc") ||
      v.startsWith("fd") ||
      /^fe[89ab]/.test(v) // fe80::/10 link-local
    );
  }

  return true;
};

const hostCache = new Map<string, boolean>();

export async function assertPublicUrl(rawUrl: string) {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new LinkError("That doesn't look like a valid link.", true);
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new LinkError("Only http and https links are supported.", true);
  }

  const host = url.hostname.replace(/^\[|\]$/g, "");

  if (hostCache.get(host)) return;

  const addresses = net.isIP(host)
    ? [host]
    : await dns
        .lookup(host, { all: true })
        .then((list) => list.map((a) => a.address))
        .catch(() => {
          throw new LinkError(
            "We couldn't find that website. Check the link and try again.",
            true
          );
        });

  if (!addresses.length || addresses.some(isPrivateIp)) {
    throw new LinkError(
      "That link points to a private address, so it can't be read.",
      true
    );
  }

  hostCache.set(host, true);
}

// ----- Turning HTML into clean text ---------------------------------------

const HEADING = /^h([1-6])$/;
const TEXT_BLOCKS = new Set(["p", "pre", "blockquote", "figcaption", "dt", "dd"]);

const clean = (value: string | null | undefined) =>
  (value || "").replace(/\s+/g, " ").trim();

// Readability returns article HTML; flatten it to readable text with
// "## Heading" and "- item" markers so chunking keeps the structure.
function htmlToText(articleHtml: string): string {
  const doc = new JSDOM(`<body>${articleHtml}</body>`, {
    virtualConsole: new VirtualConsole(),
  }).window.document;

  const lines: string[] = [];

  const walk = (node: Node) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === 3) {
        const text = clean(child.textContent);
        if (text) lines.push(text);
        return;
      }

      if (child.nodeType !== 1) return;

      const el = child as Element;
      const tag = el.tagName.toLowerCase();
      const heading = tag.match(HEADING);

      if (heading) {
        const text = clean(el.textContent);
        if (text) lines.push(`${"#".repeat(Math.max(2, +heading[1]))} ${text}`);
      } else if (tag === "li") {
        const text = clean(el.textContent);
        if (text) lines.push(`- ${text}`);
      } else if (tag === "tr") {
        const cells = Array.from(el.querySelectorAll("th,td"))
          .map((c) => clean(c.textContent))
          .filter(Boolean);
        if (cells.length) lines.push(cells.join(" | "));
      } else if (TEXT_BLOCKS.has(tag)) {
        const text = clean(el.textContent);
        if (text) lines.push(text);
      } else if (tag !== "script" && tag !== "style") {
        walk(el);
      }
    });
  };

  walk(doc.body);

  // Drop immediate repeats (common with captions and duplicated blocks)
  return lines.filter((line, i) => line !== lines[i - 1]).join("\n\n");
}

function extractFromHtml(html: string, url: string): Extracted | null {
  const dom = new JSDOM(html, { url, virtualConsole: new VirtualConsole() });
  const document = dom.window.document;
  const fallbackTitle =
    document.querySelector('meta[property="og:title"]')?.getAttribute("content") ||
    document.title ||
    "";

  const article = new Readability(document, { charThreshold: 200 }).parse();
  if (!article?.content) return null;

  return {
    title: clean(article.title || fallbackTitle),
    published: clean(article.publishedTime),
    text: htmlToText(article.content),
  };
}

// ----- Step 1: plain fetch -------------------------------------------------

async function fetchSource(startUrl: string): Promise<Extracted | null> {
  let current = startUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    // Re-check every hop so a redirect can't lead to a private address
    await assertPublicUrl(current);

    const res = await fetch(current, {
      redirect: "manual",
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml,application/pdf,text/plain;q=0.9,*/*;q=0.5",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      current = new URL(location, current).toString();
      continue;
    }

    if (!res.ok) return null; // blocked or failing: let the browser try

    const length = Number(res.headers.get("content-length") || 0);
    if (length > MAX_BYTES) {
      throw new LinkError("That page is too large to read (over 10 MB).", true);
    }

    const type = (res.headers.get("content-type") || "").toLowerCase();

    if (type.includes("application/pdf")) {
      const buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.length > MAX_BYTES) {
        throw new LinkError("That PDF is too large to read (over 10 MB).", true);
      }
      const name = decodeURIComponent(
        new URL(current).pathname.split("/").pop() || "PDF document"
      );
      return {
        title: name,
        published: "",
        text: await extractPDFText(buffer),
      };
    }

    const body = await res.text();

    if (type.includes("text/plain")) {
      return { title: new URL(current).hostname, published: "", text: body };
    }

    if (type.includes("html") || type.includes("xml") || !type) {
      return extractFromHtml(body, current);
    }

    throw new LinkError(
      "That link isn't a web page, PDF or text file, so it can't be read.",
      true
    );
  }

  throw new LinkError("That link redirects too many times.");
}

// ----- Step 3: headless Chrome fallback -----------------------------------

async function renderWithBrowser(url: string): Promise<string> {
  const browser = await puppeteer.launch({
    headless: true,
    args:
      process.platform === "linux"
        ? ["--no-sandbox", "--disable-setuid-sandbox"]
        : [],
  });

  try {
    const page = await browser.newPage();
    await page.setUserAgent(USER_AGENT);
    await page.setViewport({ width: 1366, height: 900 });

    // Skip heavy assets, and refuse any request that targets a private address
    await page.setRequestInterception(true);
    page.on("request", async (request) => {
      try {
        if (["image", "media", "font"].includes(request.resourceType())) {
          return request.abort();
        }
        await assertPublicUrl(request.url());
        return request.continue();
      } catch {
        return request.abort();
      }
    });

    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
    // Give client-side rendering a moment, but never wait for endless polling
    await page
      .waitForNetworkIdle({ idleTime: 800, timeout: 8_000 })
      .catch(() => undefined);

    return await page.content();
  } finally {
    await browser.close();
  }
}

// ----- Public entry point --------------------------------------------------

export async function extractTextFromLink(rawUrl: string): Promise<string> {
  const url = normalizeUrl(rawUrl);
  await assertPublicUrl(url);

  let result: Extracted | null = null;

  try {
    result = await fetchSource(url);
  } catch (error) {
    if (error instanceof LinkError && error.fatal) throw error;
    console.log("Direct fetch failed, trying browser:", String(error));
  }

  if (!result || result.text.length < MIN_CHARS) {
    try {
      const rendered = extractFromHtml(await renderWithBrowser(url), url);
      if (rendered && (!result || rendered.text.length > result.text.length)) {
        result = rendered;
      }
    } catch (error) {
      if (error instanceof LinkError && error.fatal) throw error;
      console.log("Browser fallback failed:", String(error));
    }
  }

  if (!result || result.text.length < MIN_CHARS) {
    throw new LinkError(
      "We couldn't read enough text from this page. It may need a login, block automated access, or be mostly images."
    );
  }

  const header = [
    result.title ? `# ${result.title}` : "",
    `Source: ${url}`,
    result.published ? `Published: ${result.published}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return `${header}\n\n${result.text}`.slice(0, MAX_CHARS);
}

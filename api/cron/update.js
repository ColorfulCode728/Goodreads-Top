import { load } from "cheerio";
import bundledBooks from "../../src/books.json";
import { LIST_IDS, mergeBooks, readCatalogue, saveCatalogue } from "../_books.js";

const GOODREADS_HEADERS = {
  "User-Agent": "Mozilla/5.0 (compatible; BookOrbitUpdater/1.0)",
  "Accept": "text/html,application/xhtml+xml"
};

function parseListPage(html) {
  const $ = load(html);
  const books = [];
  $("a[href*='/book/show/']").each((_, link) => {
    const href = $(link).attr("href") || "";
    const idMatch = href.match(/\/book\/show\/(\d+)/);
    if (!idMatch) return;
    const row = $(link).closest("tr");
    const title = ($(link).text() || $(link).attr("title") || "").trim();
    if (!title) return;
    const author = row.find("a[href*='/author/show/']").first().text().trim();
    const ratingText = row.find(".minirating").text().replace(/\s+/g, " ").trim();
    const match = ratingText.match(/(\d+(?:\.\d+)?)\s*avg rating\s*[—–-]\s*([\d,]+)\s*ratings?/i);
    books.push({
      id: idMatch[1], title, author,
      rating: match ? Number(match[1]) : 0,
      ratingsCount: match ? Number(match[2].replace(/,/g, "")) : 0,
      goodreadsUrl: href.startsWith("http") ? href : `https://www.goodreads.com${href}`
    });
  });
  const pages = [];
  $("a[href*='page=']").each((_, link) => {
    const m = ($(link).attr("href") || "").match(/[?&]page=(\d+)/);
    if (m) pages.push(Number(m[1]));
  });
  return { books, totalPages: Math.max(1, ...pages) };
}

async function scrapePage(listId, page) {
  const url = `https://www.goodreads.com/list/show/${listId}?page=${page}`;
  const response = await fetch(url, { headers: GOODREADS_HEADERS });
  if (!response.ok) throw new Error(`List ${listId}, page ${page}: HTTP ${response.status}`);
  const html = await response.text();
  const parsed = parseListPage(html);
  if (!parsed.books.length) {
    const $ = load(html);
    const title = $("title").text().trim() || "unknown";
    throw new Error(`List ${listId}, page ${page} returned no books (page title: ${title}). Goodreads may be blocking automated access or changed its markup.`);
  }
  return parsed;
}

async function scrapeList(listId) {
  const first = await scrapePage(listId, 1);
  const total = Math.min(first.totalPages, 100);
  const all = new Map(first.books.map(book => [book.id, book]));
  for (let page = 2; page <= total; page++) {
    await new Promise(resolve => setTimeout(resolve, 900));
    const result = await scrapePage(listId, page);
    for (const book of result.books) all.set(book.id, book);
  }
  return [...all.values()];
}

export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(500).json({ error: "Missing BLOB_READ_WRITE_TOKEN. Connect Vercel Blob and add its token." });
  }
  try {
    const existing = await readCatalogue(bundledBooks);
    const fresh = [];
    const listResults = [];
    for (const listId of LIST_IDS) {
      const books = await scrapeList(listId);
      fresh.push(...books);
      listResults.push({ listId, books: books.length });
    }
    const merged = mergeBooks(existing, fresh);
    await saveCatalogue(merged);
    return res.status(200).json({
      ok: true, updatedAt: new Date().toISOString(),
      lists: listResults, refreshedListEntries: fresh.length, uniqueBooks: merged.length
    });
  } catch (error) {
    console.error("Monthly Goodreads refresh failed:", error);
    return res.status(502).json({
      ok: false, error: error.message,
      note: "The saved catalogue was not overwritten; the previous version remains available."
    });
  }
}

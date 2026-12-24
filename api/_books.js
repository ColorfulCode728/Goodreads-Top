import { list, put } from "@vercel/blob";

export const LIST_IDS = ["35080", "117146", "36647", "35708", "35177"];
const BLOB_PATH = "bookorbit/books.json";

export async function readCatalogue(fallback = []) {
  const result = await list({ prefix: BLOB_PATH, limit: 10 });
  const blob = result.blobs.find(item => item.pathname === BLOB_PATH);
  if (!blob) return fallback;
  const response = await fetch(blob.url, { cache: "no-store" });
  if (!response.ok) throw new Error(`Could not read saved catalogue (${response.status})`);
  return await response.json();
}

export async function saveCatalogue(books) {
  await put(BLOB_PATH, JSON.stringify(books), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json; charset=utf-8"
  });
}

export function normalizeBook(row) {
  const idMatch = String(row.url || "").match(/\/book\/show\/(\d+)/);
  const id = idMatch?.[1] || String(row.id || "");
  return {
    id,
    title: row.title || row.name || "",
    author: row.author || "",
    rating: Number(row.rating) || 0,
    ratingsCount: Number(row.ratingsCount ?? row.r_count) || 0,
    reviewsCount: Number(row.reviewsCount) || 0,
    summary: row.summary || "",
    genres: Array.isArray(row.genres) ? row.genres : [],
    firstPublished: row.firstPublished || "",
    kindlePrice: row.kindlePrice || "",
    goodreadsUrl: row.goodreadsUrl || row.url || ""
  };
}

export function mergeBooks(existing, incoming) {
  const byId = new Map();
  for (const raw of existing) {
    const book = normalizeBook(raw);
    if (book.id) byId.set(book.id, book);
  }
  for (const raw of incoming) {
    const fresh = normalizeBook(raw);
    if (!fresh.id) continue;
    const old = byId.get(fresh.id);
    byId.set(fresh.id, old ? {
      ...old,
      ...fresh,
      // Listopia rows do not provide descriptions or genres. Retain richer
      // metadata already stored in the catalogue.
      summary: fresh.summary || old.summary,
      genres: fresh.genres.length ? fresh.genres : old.genres,
      reviewsCount: fresh.reviewsCount || old.reviewsCount,
      firstPublished: fresh.firstPublished || old.firstPublished,
      kindlePrice: fresh.kindlePrice || old.kindlePrice
    } : fresh);
  }
  return [...byId.values()];
}

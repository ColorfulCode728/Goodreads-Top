import bundledBooks from "../src/books.json";
import { readCatalogue } from "./_books.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    const books = await readCatalogue(bundledBooks);
    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=3600");
    return res.status(200).json({ books, count: books.length });
  } catch (error) {
    console.error("Catalogue read failed:", error);
    return res.status(200).json({ books: bundledBooks, count: bundledBooks.length, fallback: true });
  }
}

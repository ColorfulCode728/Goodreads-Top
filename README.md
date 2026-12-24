# BookOrbit

A responsive book discovery page built from the supplied `distinct_books.csv` catalogue (1,225 books).

## Features
- Random book picker from either the full catalogue or current filtered results
- Browse/search by title, author, or genre
- Filter by genre and minimum Goodreads rating
- Sort by most ratings, highest rating, title, or publication date
- Book detail modal with description, genres, rating, and Goodreads link
- Responsive layout for mobile and desktop

## Run locally
```bash
npm install
npm run dev
```

## Deploy to Vercel
1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Keep the framework preset as **Vite**. Build command: `npm run build`; output directory: `dist`.
4. Deploy. No environment variables or backend are required.

The catalogue is bundled as `src/books.json`, so the site works as a static deployment.

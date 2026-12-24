# BookOrbit — monthly Goodreads Listopia refresh

BookOrbit includes the book picker and a monthly server-side refresh of these five Goodreads lists:
- https://www.goodreads.com/list/show/35080
- https://www.goodreads.com/list/show/117146
- https://www.goodreads.com/list/show/36647
- https://www.goodreads.com/list/show/35708
- https://www.goodreads.com/list/show/35177

The starting catalogue combines the supplied deduplicated CSV with the original BookOrbit metadata. Records are deduplicated by Goodreads numeric book ID. Monthly refreshes update title, author, rating, rating count, and Goodreads URL while retaining existing descriptions, genres, publication dates, and Kindle prices.

## Deploy

1. Push this folder to GitHub and import it into Vercel.
2. In Vercel, open **Storage → Create Database → Blob**, then connect the Blob store to this project.
3. Confirm `BLOB_READ_WRITE_TOKEN` is available in the project's environment variables.
4. Add a strong `CRON_SECRET` environment variable to protect manual refresh requests.
5. Deploy.

`vercel.json` schedules `/api/cron/update` at 05:00 UTC on the first day of every month (`0 5 1 * *`).

## Manual refresh

```bash
curl -X POST https://YOUR-VERCEL-DOMAIN/api/cron/update \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

## Storage and limitations

The live catalogue is persisted in Vercel Blob; it is not a Google Sheet or a GitHub CSV. The website reads it through `/api/books`. Vercel's function filesystem is not used for persistent updates.

Goodreads may rate-limit or block Vercel requests, or change its page layout. If any of the five list downloads fails, the refresh is aborted and the previous catalogue remains intact. This does not bypass Goodreads access controls. Verify current Vercel Cron limits for your plan before relying on scheduled execution.

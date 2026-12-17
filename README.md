# MADURAI — THE LIVING CITY

An original, stylized, bilingual (English / தமிழ்) 3D heritage guide to Madurai with 23 landmarks in five categories.

## Run
    npm install
    npm run dev        # http://localhost:5173
    npm run build      # production site in dist/  (upload this folder)
    npm run preview    # serve dist/ locally
    npm run audit      # dependency audit

## Before you publish
Edit `src/config.js`: set `name` and your portfolio `url` (https). The footer shows "© current year name" once a name is set. Then run `npm run build`.

## Hosting
Upload the contents of `dist/`. Use a host that can send response headers (Netlify, Cloudflare Pages, Vercel, or any server):
`dist/_headers` (Netlify / Cloudflare Pages) and `vercel.json` (Vercel, deploy from source) set CSP with Trusted Types, nosniff,
frame protection, Referrer-Policy, Permissions-Policy, COOP/CORP and HSTS. GitHub Pages cannot send these headers.
Photos come from Wikipedia / Wikimedia Commons and maps from Google Maps, so the page needs internet access for those parts.
If you add an external service, add its host to the CSP in both header files.

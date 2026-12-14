# Pawtine website

Static site built with [Astro](https://astro.build), deployed to GitHub Pages by GitHub Actions.

## Run it locally (Windows)

Install Node.js 24 LTS from https://nodejs.org, then in PowerShell:

```powershell
cd C:\pawtine-website
npm install
npm run dev      # http://localhost:4321 (shows draft posts)
npm run lint     # ESLint
npm run build    # type-check + production build into .\dist
npm run preview  # serve .\dist locally
```

Every push to `main` runs lint + build and deploys. Pull requests run lint + build only.

## Before the first deploy

1. `src/consts.ts`: set `SITE_URL` to your domain, e.g. `https://pawtine.example`.
2. `public/CNAME`: the same domain with no `https://`, e.g. `pawtine.example`.
3. Support, privacy, terms and feedback pages live on the legal site (repo `pawtine-legal`). Their URLs are `LEGAL` in `src/consts.ts`; the footer links straight there, and `/support`, `/privacy` and `/terms` redirect there (`redirects` in `astro.config.ts`). Don't copy their text into this site.
4. Optional: add a 1200×630 `public/og-image.png` and set `DEFAULT_OG_IMAGE = '/og-image.png'` in `src/consts.ts`.
5. Optional: swap the App Store button in `src/components/AppStoreButton.astro` for Apple's official badge (Apple's marketing guidelines prefer it).

## Adding a food

Foods live in `src/data/foods.json`, under `"foods"`. Each entry uses the same fields as the app's `pet_food_safety` table:

```json
{
  "name": "Blueberries",
  "aliases": ["blueberry"],
  "dog_verdict": "SAFE",
  "cat_verdict": "CAREFUL",
  "dog_reason": "One or two sentences on why.",
  "cat_reason": "One or two sentences on why.",
  "notes": "Only if … (or null)",
  "sources": ["ASPCA", "RSPCA Australia"],
  "last_reviewed": "2026-12-14"
}
```

- **Verdicts** must be `SAFE`, `CAREFUL` or `DANGEROUS` (any case). The build fails on anything else.
- **sources** can be a list of names, a list of `{ "name": "...", "url": "..." }`, or one string separated by commas/semicolons. `ASPCA` and `RSPCA Australia` get links automatically.
- **notes** is optional (`null` or leave it out). It shows as "Only if" on both the dog and cat pages.
- The URL is made from the name: "Peanut butter" → `/can-dogs-eat/peanut-butter/` and `/can-cats-eat/peanut-butter/`. To choose your own, add `"slug": "peanut-butter"`. Once a page is live, don't change its slug.
- **last_reviewed** (YYYY-MM-DD) is the date you last checked the entry against its sources. It shows as "Last reviewed" on the page and as the sitemap date. The build warns about foods without one.
- **Christmas checker**: a Christmas food shows a verdict once a reviewed entry has a matching `name` or alias. The names each item looks for are in `src/lib/christmas.ts`. Until then the food is hidden from the page (never shown without a verdict); the build lists the hidden ones.
- Each food creates two pages, a line on `/can-my-pet-eat/`, and two sitemap entries.
- Only add foods that have been reviewed. Entries with `"sample": true` show in `npm run dev` only and never in a production build. Delete the five sample entries when you add the real list.

Run `npm run build` afterwards. It checks the file and stops with a clear message if a field is missing or a slug is duplicated.

## Adding a blog post

Create a Markdown file in `src/content/blog/`. The file name becomes the URL (`my-post.md` → `/blog/my-post/`).

```markdown
---
title: "Your post title"
description: "One sentence for search results (max 155 characters)."
date: 2027-01-15
updated: 2027-02-01        # optional
draft: false               # true = only in npm run dev, never in a production build
tags: [dogs, food-safety]  # chips on the post and index; used for "Related posts"
---

Post body in Markdown…
```

Then run `npm run og:blog` to make its share image (`public/images/og/blog/<slug>.jpg`). The build warns and uses the site image until you do.

Each post gets, automatically:
- Article structured data (author and publisher Pawtine), canonical URL and share image.
- A search title of at most 60 characters: the full title stays as the H1; a long title drops its trailing "(…)" or is cut at its "?" or ":".
- "Related posts": the 2 posts sharing the most specific tags.
- The App Store button at the end.
- Links on the words "Christmas plate checker" and "food scanner", and a sideways-scrolling box around tables (`src/lib/blog-markdown.ts`).
- A sitemap entry (and an IndexNow ping on deploy).

Posts listed in `HOLIDAY_SERIES` (`src/lib/blog.ts`) get the "Christmas and New Year" banner linking to each other.

Images: put them in `public/blog/` and reference them as `![Alt text](/blog/photo.jpg)`.

## Homepage

The homepage is a port of `design-reference/home.dc.html` (target renders: `pawtine-site-desktop.png`, `pawtine-site-mobile.png`).

- Markup and copy: `src/pages/index.astro`. Interactive parts (word rotator, hero phone, scanner steps, food checker, Milo's day, feature tabs): `src/scripts/home.ts`.
- Copy and data for those parts: `src/lib/home-data.ts`. The food checker and hero phone take their verdicts from reviewed entries in `foods.json`. If one of those foods ever loses its entry, it falls back to the design's sample copy and `npm run build` prints a [home] warning.
- Images: `public/images/`. Fonts: Fraunces + Nunito from Google Fonts.

Checking the homepage against the design (needs Microsoft Edge, which Windows already has):

```powershell
npm run build
npm run preview -- --port 4330        # leave running, open a second terminal
npm run test:home                     # clicks through every interactive part
npm run compare -- http://localhost:4330 C:\temp\cmp   # side-by-side PNGs: reference left, ours right
```

## AI scanner launch switch

In `src/consts.ts`:

```ts
export const aiScannerLive = true;
```

The AI scanner shipped in Pawtine 1.1, so this is `true`: every page uses the live wording ("Snap any food…") and App Store buttons. Setting it back to `false` would bring back the "Coming soon" badges and "Coming soon to Pawtine" wording. The barcode scanner and other features don't change.

## Christmas plate checker

`/christmas-pet-safety/`: page in `src/pages/christmas-pet-safety.astro`, data in `src/lib/christmas.ts`, behaviour and the 1080×1350 share card in `src/scripts/christmas.ts`. Verdicts come only from reviewed `foods.json` entries. It runs entirely in the browser (no cookies, nothing stored); the selection is kept in the URL so a plate can be shared as a link. Test: `npm run test:christmas` (with `npm run dev` running).

## Images

Source PNGs of the App Store screenshots and banners are in `assets/app-screens/`. After adding or replacing one, run `npm run images`: it writes the WebP sizes to `public/images/app/`, the home share image (`public/images/og-image.jpg`), the Christmas share image and the WebP homepage photos. Screenshot captions and alt text are in `TOUR` in `src/lib/home-data.ts`.

## SEO and AI search

- **Check:** `npm run build` then `npm run check:seo`. It checks every built page: title ≤ 60 and description ≤ 155 characters (and unique), canonical, Open Graph/Twitter tags, structured data, image sizes, the App Store link, sitemap ↔ pages, robots.txt and food-page links.
- **Links:** with `npx astro preview --port 4330` running, `npm run test:links` clicks every footer link, follows the /support, /privacy and /terms redirects, and checks every internal link in `dist/` resolves.
- **Structured data:** Organization on every page (`src/layouts/Base.astro`; add your social profiles to `SOCIAL_PROFILES` in `src/consts.ts`), WebSite + MobileApplication + FAQPage on the home page, FAQPage + WebPage (with `lastReviewed`) on food pages, FAQPage on the Christmas checker, BreadcrumbList on every other page.
- **Test in Google:** open https://search.google.com/test/rich-results, choose **URL**, paste e.g. `https://getpawtine.com/christmas-pet-safety/`, then **Test URL**. Before the site is live, choose **Code** and paste the page source (in the browser: right-click › View page source › copy all). Also try https://validator.schema.org for the full schema check.
- **AI assistants:** `/llms.txt` is a plain-English summary with links, built from the same data as the pages. robots.txt welcomes all crawlers.

## IndexNow (Bing)

The key is `INDEXNOW_KEY` in `src/consts.ts`, published at `https://getpawtine.com/<key>.txt` (the file is in `public/`). It isn't secret. On every push to `main`, the deploy workflow hashes each page (`dist/indexnow-manifest.json`), compares with the live site's copy, and after deploying sends only the changed URLs to `api.indexnow.org`. The first deploy sends every page. To send manually: `npm run build && node scripts/indexnow.mjs manifest && npm run indexnow`. To change the key, replace both the constant and the `.txt` file.

## Where things are

| Path | What |
| --- | --- |
| `src/consts.ts` | Domain, App Store ID/URL |
| `src/styles/global.css` | Colours and styles (Soft depth) |
| `src/layouts/Base.astro` | `<head>`: meta, Open Graph, Smart App Banner, JSON-LD |
| `src/pages/` | One file per route |
| `src/components/FoodPage.astro` | Food page template + FAQPage JSON-LD |
| `src/lib/foods.ts` | Reads and validates `foods.json`, wording of verdict sentences |
| `src/pages/sitemap.xml.ts`, `robots.txt.ts` | Generated at build time from `SITE_URL` |
| `.github/workflows/deploy.yml` | CI + deploy |

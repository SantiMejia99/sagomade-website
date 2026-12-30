# MR 021: Search and sharing

**Status:** built, waiting for the owner · **Branch:** `main-site/seo-sharing` · **PR title:** Give every page its own title, description and share picture
**Written by:** orchestrator · **Built by:** `implementer` agent
**Base:** `main`. PR 15 and PR 16 edit `index.html`; keep changes there small.

## Goal
Every address is titled "Sago Made", has no description or share picture, and any wrong address or missing file answers 200 with the home page.
Link previews do not run scripts, so the answer has to be in the HTML that Vercel serves.

## In scope
- **One source** for page facts, `src/lib/page-meta.ts` or similar: title, description and share picture for home, about, contact and the 14 projects.
  Projects use `projectData.json`: the title as it is, the description from the first sentences of `overview`, whole sentences, 160 characters
  at most where possible. Home, about and contact: plain factual descriptions built only from what the site already says; list them in Review notes, because the
  owner has to approve those words.
- **At build time** a small Vite plugin or post-build step writes an HTML file for every address (`dist/projects/7/index.html` …) from the built
  `index.html` with its own `<title>`, description, canonical address (`https://www.sagomade.com/...`), Open Graph and Twitter tags.
- **In the browser** the title follows the page on navigation.
- `robots.txt` and `sitemap.xml` generated from the same source. `/lab/*` and `?drafts` stay out of both.
- **Share pictures:** 1200 x 630 JPG per project from its own hero image, plus one for the site from the logo on `#0d0d0d`. Made by a small Python script beside
  `scripts/image_variants.py`, committed, 200 KB at most each. No text drawn on them.
- **Real 404s:** `vercel.json` without the catch-all rewrite. Known addresses are served from their files; anything else gets `404.html` (the
  app, showing its own 404 page) with status 404. Project ids that do not exist too. A trailing slash must not create a second address.
  A missing file under `/projects/`, `/videos/`, `/fonts/` must answer 404, not a cached page.
- `PR 15` keeps `/lab/galaxy` as a client-side redirect to `/`. Add it as a Vercel redirect so it does not become a 404.

## Out of scope
Any visible change to a page. Structured data. Analytics. New dependencies.

## Acceptance criteria
- [ ] For all 17 addresses, the served HTML (scripts off) has a unique title, description, canonical and an existing share picture.
- [ ] Unknown page, unknown project id and missing media: 404. Check with a local server that follows `vercel.json`; final proof is the Vercel preview.
- [ ] Every address still opens directly and by clicking, without hydration or console errors.
- [ ] Page appearance is unchanged. `scripts/check.sh` passes.

## Privacy notes
- Only what the public site already shows. No email address in tags.

## Review notes (filled by /end)
- Diff read in full; statuses, tags and share pictures checked again by the orchestrator on the local server.
- Words the owner has to approve, all in `src/lib/page-meta.ts`: the descriptions of home, about and contact, the home title "Sago Made | Santiago Mejia, designer in Toronto", and the titles "About | Sago Made",
  "Contact | Sago Made" and "404 | Sago Made". Projects use his own title and first sentences.
- Six project descriptions (1, 4, 5, 7, 9, 12) are longer than 160 characters because their first sentence is. Project 3's own text has a slip that
  previews will now show: "felt intentional and beautifully".
- Only the Vercel preview can prove the real 404s and that `/projects` does not list files.
- The cache rules also cover 404 answers, so a browser may remember a missing picture for up to a day. Vercel's `headers` cannot tell them apart.
- 2026-12-29: `main` merged in after MR 018 and MR 023. The home title and description now carry the owner's name; About uses the intro line of the new page.

# Fernanda Yoneda — Pilates Clínico

Bilingual (Portuguese & English) single-file website for Fernanda Yoneda — Clinical Pilates in Lisbon and online.

- **Live site:** https://fernandayoneda.pages.dev
- **File:** `index.html` (self-contained HTML, CSS, JS, and embedded images)

## Redeploy to Cloudflare Pages

```bash
mkdir -p dist && cp index.html dist/
npx wrangler pages deploy dist --project-name=fernandayoneda --branch=main --commit-dirty=true
```

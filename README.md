# Soft Editorial Link-in-Bio Page

A warm, minimal link-in-bio page designed for Instagram's in-app browser — with one simple configuration file (`config.js`) and a built-in live visual editor so you can customize everything without touching code.

## Quick start (2 minutes)

1. **Preview & customize locally:** Double-click `index.html` to open it in your browser.
2. Click the **Customize** button in the top-left corner.
3. Update her name, Instagram `@handle`, bio, profile photo (upload straight from your computer or phone), social links, featured link cards, collabs card, and color palette — every change updates live.
4. Open the **Style & Save** tab and click **Download config.js**.
5. Replace the `config.js` file in this folder with the downloaded one.

## Publishing for free

Because this site uses plain HTML, CSS, and JavaScript (no build step required), you can host it free anywhere:

- **Netlify Drop (fastest):** Go to [app.netlify.com/drop](https://app.netlify.com/drop) and drag this entire folder onto the page. You get an instant live URL to paste into her Instagram bio.
- **Vercel:** Run `npx vercel` inside this folder, or import the folder via GitHub on [vercel.com](https://vercel.com).
- **GitHub Pages:** Push this folder to a GitHub repository, open **Settings → Pages**, and deploy from the `main` branch.

## Editing later

On the live published site, the **Customize** button stays hidden so visitors see a clean editorial page. Whenever you or she wants to make changes later:

- Add `?edit` to the end of the live URL (for example, `https://your-site.netlify.app/?edit`), make your tweaks visually, click **Download config.js**, and re-upload `config.js`.
- Or edit `config.js` directly in any text editor.

## Files

- `index.html` — Page structure and visual editor drawer
- `styles.css` — Soft editorial design system and 4 curated color palettes
- `config.js` — All profile details, social buttons, link cards, and collabs settings
- `app.js` — Live renderer, share/copy actions, photo cropper, and config exporter
- `icons.js` — Crisp built-in SVG icons
- `avatar.svg` — Default botanical placeholder portrait

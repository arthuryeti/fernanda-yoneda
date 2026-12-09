/**
 * Cloudflare Pages Function — GET /live-config
 * Serves the latest published profile from Cloudflare KV directly as JS
 * before app.js boots, so visitors see live updates with zero flash.
 */
export async function onRequestGet({ env }) {
  const lines = ["window.__LIVE_BACKEND__ = true;"];

  if (env && env.PROFILE_KV) {
    try {
      const saved = await env.PROFILE_KV.get("profile");
      if (saved) {
        // Validate JSON and safely escape script-closing sequences
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === "object" && parsed.profile && Array.isArray(parsed.links)) {
          const safeJson = JSON.stringify(parsed)
            .replace(/</g, "\\u003c")
            .replace(/\u2028/g, "\\u2028")
            .replace(/\u2029/g, "\\u2029");
          lines.push(`window.PROFILE_CONFIG = ${safeJson};`);
        }
      }
    } catch (_) {
      // Fall back silently to static config.js
    }
  }

  return new Response(lines.join("\n") + "\n", {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate"
    }
  });
}

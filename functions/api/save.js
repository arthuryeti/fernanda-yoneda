/**
 * Cloudflare Pages Function — POST /api/save & DELETE /api/save
 * Validates the edit passcode against env.EDIT_PIN and persists the
 * published profile JSON into Cloudflare KV (PROFILE_KV).
 */

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function constantTimeEqual(a, b) {
  const enc = new TextEncoder();
  const bufA = enc.encode(String(a || ""));
  const bufB = enc.encode(String(b || ""));
  if (bufA.length !== bufB.length) return false;
  let diff = 0;
  for (let i = 0; i < bufA.length; i++) {
    diff |= bufA[i] ^ bufB[i];
  }
  return diff === 0;
}

function checkPin(request, env, bodyPin) {
  const expected = env && env.EDIT_PIN ? String(env.EDIT_PIN).trim() : "";
  if (!expected) {
    return { ok: false, status: 500, error: "Server edit passcode is not configured." };
  }
  const provided = String(request.headers.get("x-edit-pin") || bodyPin || "").trim();
  if (!provided || !constantTimeEqual(provided, expected)) {
    return { ok: false, status: 401, error: "Incorrect passcode." };
  }
  return { ok: true };
}

export async function onRequestPost({ request, env }) {
  if (!env || !env.PROFILE_KV) {
    return jsonResponse({ error: "Storage binding PROFILE_KV is not configured." }, 500);
  }

  let payload;
  try {
    payload = await request.json();
  } catch (_) {
    return jsonResponse({ error: "Invalid JSON payload." }, 400);
  }

  const auth = checkPin(request, env, payload && payload.pin);
  if (!auth.ok) {
    return jsonResponse({ error: auth.error }, auth.status);
  }

  const config = payload && payload.config;
  if (!config || typeof config !== "object" || !config.profile || !Array.isArray(config.links)) {
    return jsonResponse({ error: "Invalid profile configuration." }, 400);
  }

  const serialized = JSON.stringify(config);
  if (serialized.length > 350000) {
    return jsonResponse({ error: "Profile data is too large (try a smaller photo)." }, 413);
  }

  await env.PROFILE_KV.put("profile", serialized);
  return jsonResponse({ ok: true, savedAt: new Date().toISOString() }, 200);
}

export async function onRequestDelete({ request, env }) {
  if (!env || !env.PROFILE_KV) {
    return jsonResponse({ error: "Storage binding PROFILE_KV is not configured." }, 500);
  }

  const auth = checkPin(request, env, "");
  if (!auth.ok) {
    return jsonResponse({ error: auth.error }, auth.status);
  }

  await env.PROFILE_KV.delete("profile");
  return jsonResponse({ ok: true }, 200);
}

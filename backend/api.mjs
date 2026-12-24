// Timeblockplanner's own Worker API: Google sign-in with sessions in D1, the
// pricing/entitlement answers the pages read, plan sync for paid tiers, the
// contact form store, and the platform events endpoint. Payment runs on the
// owner's Waffo store; the Worker picks test keys on the preview and live keys
// on production by its environment, never by which keys it happens to find.
// With no keys bound (today: the owner has not added them) every paid route
// answers an honest not-connected error and no checkout can start.
import { WaffoPancake, verifyWebhook } from "@waffo/pancake-ts";

const SESSION_COOKIE = "tp_session";
// A guest's paid order id, stowed by the return page so the purchase follows
// the buyer into sign-in and is claimed there.
const CLAIM_COOKIE = "tp_claim";
// Each sign-in attempt gets its own cookie — the name ends in a per-attempt
// id — so a second start never overwrites the first attempt's browser proof.
const STATE_COOKIE_PREFIX = "tp_oa_";
const SESSION_SECONDS = 30 * 24 * 3600;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

const redirect = (location, headers) =>
  new Response(null, { status: 302, headers: { Location: location, "Cache-Control": "no-store", ...(headers ?? {}) } });

const hex = (bytes) =>
  [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");

const wantsHtml = (request) => (request.headers.get("Accept") ?? "").includes("text/html");

const safeNext = (raw) => {
  const value = String(raw ?? "/");
  return value.startsWith("/") && !value.startsWith("//") && !value.includes("://") ? value : "/";
};

function parseCookies(request) {
  const out = {};
  for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
    const at = part.indexOf("=");
    if (at > 0) out[part.slice(0, at).trim()] = part.slice(at + 1).trim();
  }
  return out;
}

const cookie = (name, value, maxAge, path = "/") =>
  `${name}=${value}; Path=${path}; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

const clearCookie = (name, path = "/") => `${name}=; Path=${path}; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

function payCredentials(env) {
  const preview = env.SHIPSITE_ENVIRONMENT === "preview";
  const merchantId = preview ? env.PAYMENT_TEST_MERCHANT_ID : env.PAYMENT_MERCHANT_ID;
  const privateKey = preview ? env.PAYMENT_TEST_PRIVATE_KEY : env.PAYMENT_PRIVATE_KEY;
  return merchantId && privateKey ? { merchantId, privateKey, mode: preview ? "test" : "live" } : null;
}

const clientCache = new WeakMap();
function waffoClient(creds) {
  let client = clientCache.get(creds);
  if (!client) {
    client = new WaffoPancake({ merchantId: creds.merchantId, privateKey: creds.privateKey });
    clientCache.set(creds, client);
  }
  return client;
}

async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value)));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Sessions live in shipsite_sessions, the platform's contract table: the
// cookie holds the raw token, the row only its SHA-256 hash with the Google
// subject and an ISO expiry. A session whose subject has no user row yet (a
// fresh database, or a hand-written row) is provisioned here, free tier, so
// checkout and sync always have a user to bind to.
async function getSession(request, env) {
  const token = parseCookies(request)[SESSION_COOKIE];
  if (!token || token.length > 128 || !env.DB) return null;
  try {
    const hash = await sha256Hex(token);
    const row = await env.DB
      .prepare(
        "SELECT s.user_sub AS sub, s.user_email AS email, s.expires_at, u.id AS user_id, u.tier FROM shipsite_sessions s LEFT JOIN users u ON u.google_subject = s.user_sub WHERE s.token_hash = ?"
      )
      .bind(hash)
      .first();
    if (!row || !row.expires_at || Date.parse(row.expires_at) <= Date.now()) return null;
    let userId = row.user_id ?? null;
    let tier = row.tier ?? "free";
    if (!userId && row.sub) {
      await env.DB.prepare("INSERT OR IGNORE INTO users (id, google_subject, email, tier) VALUES (?, ?, ?, 'free')")
        .bind(`usr_${hex(12)}`, row.sub, row.email ?? null)
        .run();
      const made = await env.DB.prepare("SELECT id, tier FROM users WHERE google_subject = ?").bind(row.sub).first();
      if (made) {
        userId = made.id;
        tier = made.tier ?? "free";
      }
    }
    return { sub: row.sub, userId, email: row.email ?? null, tier };
  } catch {
    return null;
  }
}

// The live D1 tables can predate a column the code reads (schema drift: the
// migrations were recorded as applied before product_monthly_id /
// product_annual_id existed, so "no migrations to apply" and the column is
// still missing — D1_ERROR 500 on /api/pay/status, 2026-12-24). Selecting a
// column the table lacks must degrade to "this tier has no product ids yet",
// never take a route down: retry without the drifted columns and answer null
// for them. The additive migration reconciles the table when the owner
// approves it; until then every caller gets a working answer.
async function tierLimits(env, tier) {
  if (!env.DB) return null;
  try {
    return await env.DB
      .prepare("SELECT devices, plan_history_days, premium_templates_per_month, monthly_price_cents, product_monthly_id, product_annual_id FROM plans_tiers WHERE tier = ?")
      .bind(tier)
      .first();
  } catch {
    return await env.DB
      .prepare("SELECT devices, plan_history_days, premium_templates_per_month, monthly_price_cents, NULL AS product_monthly_id, NULL AS product_annual_id FROM plans_tiers WHERE tier = ?")
      .bind(tier)
      .first();
  }
}

// --- Google sign-in ---------------------------------------------------------

async function authConfig(env) {
  return json({ sign_in_ready: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) });
}

async function authStart(request, env) {
  const origin = new URL(request.url).origin;
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return wantsHtml(request)
      ? redirect(`${origin}/?sign_in=google_auth_not_configured`)
      : json({ error: "google_auth_not_configured" }, 409);
  }
  if (!env.DB) {
    return wantsHtml(request)
      ? redirect(`${origin}/?sign_in=google_auth_not_configured`)
      : json({ error: "google_auth_not_configured" }, 409);
  }
  const nextPath = safeNext(new URL(request.url).searchParams.get("next"));
  const state = hex(16);
  const attempt = hex(8);
  try {
    // Every start gets its own consumed-once row: a second start never
    // invalidates the first attempt's proof.
    await env.DB.prepare("INSERT INTO oauth_states (state, next_path, created_at) VALUES (?, ?, ?)")
      .bind(state, nextPath, Date.now())
      .run();
  } catch {
    return wantsHtml(request)
      ? redirect(`${origin}/?sign_in=google_auth_failed`)
      : json({ error: "google_auth_failed" }, 500);
  }
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  authUrl.searchParams.set("redirect_uri", `${origin}/api/auth/google/callback`);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("prompt", "select_account");
  const headers = new Headers();
  headers.append("Set-Cookie", cookie(`${STATE_COOKIE_PREFIX}${attempt}`, state, 600, "/api/auth/google/callback"));
  return redirect(authUrl.toString(), headers);
}

function decodeIdToken(idToken) {
  try {
    const payload = String(idToken).split(".")[1];
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(normalized + "=".repeat((4 - (normalized.length % 4)) % 4)));
  } catch {
    return null;
  }
}

async function authCallback(request, env) {
  const origin = new URL(request.url).origin;
  const stateCookieNames = Object.keys(parseCookies(request)).filter((n) =>
    n.startsWith(STATE_COOKIE_PREFIX)
  );
  const fail = (code) => {
    const headers = new Headers();
    for (const name of stateCookieNames) {
      headers.append("Set-Cookie", clearCookie(name, "/api/auth/google/callback"));
    }
    return wantsHtml(request) ? redirect(`${origin}/?sign_in=${code}`, headers) : json({ error: code }, 401);
  };
  const url = new URL(request.url);
  if (url.searchParams.get("error")) return fail("google_auth_failed");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookies = parseCookies(request);
  // The proof is per attempt: the browser must hold one of this run's
  // state cookies (a name this start created) and its value must equal the
  // state Google echoed back.
  const proofName = Object.keys(cookies).find((n) => n.startsWith(STATE_COOKIE_PREFIX) && cookies[n] === state);
  if (!code || !state || !proofName || !env.DB) return fail("google_auth_failed");
  let storedNext = "/";
  try {
    // Consume the attempt atomically before the exchange: one statement
    // deletes and returns the row, so one exchange per state, the proof
    // expires after the 600 seconds the start set, and a replayed state no
    // longer exists. Both callback orders land here (Google may send the
    // error first, or code and state together).
    const row = await env.DB.prepare(
      "DELETE FROM oauth_states WHERE state = ? AND created_at > ? RETURNING next_path"
    )
      .bind(state, Date.now() - 600_000)
      .first();
    if (!row) return fail("google_auth_failed");
    if (row.next_path) storedNext = safeNext(row.next_path);
    await env.DB.prepare("DELETE FROM oauth_states WHERE created_at < ?").bind(Date.now() - 600_000).run();
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID,
        client_secret: env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return fail("google_auth_failed");
    const tokens = await tokenRes.json();
    const claims = decodeIdToken(tokens.id_token);
    if (!claims?.sub || !claims?.email || claims.email_verified === false) return fail("google_auth_failed");
    const existing = await env.DB.prepare("SELECT id, email FROM users WHERE google_subject = ?").bind(claims.sub).first();
    let userId;
    if (existing) {
      userId = existing.id;
      if (existing.email !== claims.email) {
        await env.DB.prepare("UPDATE users SET email = ? WHERE id = ?").bind(claims.email, userId).run();
      }
    } else {
      userId = `usr_${hex(12)}`;
      await env.DB.prepare("INSERT INTO users (id, google_subject, email, tier) VALUES (?, ?, ?, 'free')")
        .bind(userId, claims.sub, claims.email)
        .run();
    }
    const token = `sess_${hex(16)}`;
    const expiresAt = new Date(Date.now() + SESSION_SECONDS * 1000).toISOString();
    await env.DB.prepare(
      "INSERT INTO shipsite_sessions (id, token_hash, user_sub, user_email, expires_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(`ses_${hex(8)}`, await sha256Hex(token), claims.sub, claims.email, expiresAt).run();
    // A buyer who checked out before signing in gets their purchase now: the
    // return page's claim cookie and any paid order addressed to this Google
    // email both attach here, strongest plan wins.
    const claimed = await claimPaidOrders(env, userId, claims.email, parseCookies(request)[CLAIM_COOKIE]);
    const headers = new Headers();
    headers.append("Set-Cookie", cookie(SESSION_COOKIE, token, SESSION_SECONDS));
    headers.append("Set-Cookie", clearCookie(proofName, "/api/auth/google/callback"));
    if (claimed) headers.append("Set-Cookie", clearCookie(CLAIM_COOKIE));
    return redirect(`${origin}${safeNext(storedNext)}`, headers);
  } catch {
    return fail("google_auth_failed");
  }
}

async function authMe(request, env) {
  // owner-accounts.md (sign-in): {signedIn, user:{email,name,picture}, plan,
  // subscription} for a session, 401 without one. The header's AccountArea
  // reads this shape (accountOf) and clears its session hint on 401.
  const session = await getSession(request, env);
  if (!session) return json({ error: "unauthenticated" }, 401);
  return json({
    signedIn: true,
    user: { email: session.email, name: session.name ?? null, picture: session.picture ?? null },
    plan: session.tier ?? "free",
    subscription: Boolean(session.tier && session.tier !== "free"),
  });
}

async function authLogout(request, env) {
  const sid = parseCookies(request)[SESSION_COOKIE];
  if (sid && env.DB) {
    try {
      // One statement: the cookie holds the raw token, so the row is found by
    // its hash; the delete removes the session everywhere it is checked.
    await env.DB.prepare("DELETE FROM shipsite_sessions WHERE token_hash = ?").bind(await sha256Hex(sid)).run();
    } catch { /* the cookie is cleared regardless */ }
  }
  // A browser navigation (form post or link, Accept for text/html, no fetch
  // marker) gets 303 to the home page so signing out never leaves a raw
  // {"ok":true} page on screen; a fetch keeps the JSON answer.
  const accept = request.headers.get("accept") ?? "";
  const isFetch = (request.headers.get("x-requested-with") ?? "").toLowerCase() === "fetch";
  const browserNav = !isFetch && accept.includes("text/html");
  const headers = new Headers({
    "Cache-Control": "no-store",
    "Set-Cookie": clearCookie(SESSION_COOKIE),
  });
  if (browserNav) {
    headers.set("Location", "/");
    return new Response(null, { status: 303, headers });
  }
  headers.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
}

// --- Payments --------------------------------------------------------------

async function payStatus(env) {
  const creds = payCredentials(env);
  const plus = env.DB ? await tierLimits(env, "plus") : null;
  const pro = plus ? await tierLimits(env, "pro") : null;
  return json({
    keysBound: Boolean(creds),
    mode: creds ? creds.mode : "setup",
    project: env.SHIPSITE_PROJECT_ID ?? null,
    products: {
      plus: plus?.product_monthly_id ?? null,
      "plus-annual": plus?.product_annual_id ?? null,
      pro: pro?.product_monthly_id ?? null,
      "pro-annual": pro?.product_annual_id ?? null,
    },
  });
}

// owner-accounts.md (payments): every caller, signed in or not, gets 200 with
// their own plan and limits and every tier's limits under "plans", so a buyer
// can see, before paying and on any device, exactly what each tier sells.
async function payPlan(request, env) {
  const session = await getSession(request, env);
  const tier = session?.tier ?? "free";
  let plus = null;
  let pro = null;
  try {
    plus = env.DB ? await tierLimits(env, "plus") : null;
    pro = env.DB ? await tierLimits(env, "pro") : null;
  } catch {
    plus = null;
    pro = null;
  }
  const plusLimits = {
    devices: plus?.devices ?? 3,
    plan_history_days: plus?.plan_history_days ?? 365,
    premium_templates_per_month: plus?.premium_templates_per_month ?? 20,
  };
  const proLimits = {
    devices: pro?.devices ?? 10,
    plan_history_days: pro?.plan_history_days ?? 3650,
    premium_templates_per_month: pro?.premium_templates_per_month ?? 200,
  };
  const freeLimits = { devices: 1, plan_history_days: 30, plan_history_location: "this device only" };
  const plans = {
    free: { paid: false, checkout: "disabled", limits: freeLimits },
    plus: { paid: true, checkout: "enabled", limits: plusLimits },
    "plus-annual": { paid: true, checkout: "enabled", annual_of: "plus", limits: plusLimits },
    pro: { paid: true, checkout: "enabled", limits: proLimits },
    "pro-annual": { paid: true, checkout: "enabled", annual_of: "pro", limits: proLimits },
  };
  const paid = Boolean(tier && tier !== "free");
  const own = tier === "plus" ? plusLimits : tier === "pro" ? proLimits : freeLimits;
  return json({
    paid,
    plan: paid ? tier : "free",
    limits: own,
    used: {},
    plans,
  });
}

// The settled amount Waffo reports may arrive in dollars or cents; accept the
// representation that matches the approved amount, reject anything else.
function amountMatches(value, approvedCents) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return true; // not reported: bindings checked by order id + tier
  return Math.round(value * 100) === approvedCents || Math.round(value) === approvedCents;
}

// Atomic, idempotent grant keyed by this site's own order row: the orders
// update and the tier upgrade run as one D1 batch, and a second callback with
// the same order id is a no-op. A guest order (no user yet) is still marked
// paid; its tier reaches the buyer when they sign in and the order is claimed.
async function grantPurchase(env, orderId, providerOrderId, tier) {
  if (!env.DB) return false;
  const order = await env.DB.prepare("SELECT user_id, plan, status FROM orders WHERE id = ?").bind(orderId).first();
  if (!order || order.status === "paid" || order.plan !== tier) return false;
  const updates = [
    env.DB.prepare("UPDATE orders SET status = 'paid', provider_order_id = COALESCE(?, provider_order_id), updated_at = ? WHERE id = ? AND status != 'paid'")
      .bind(providerOrderId, Date.now(), orderId),
  ];
  if (order.user_id) {
    updates.push(env.DB.prepare("UPDATE users SET tier = ? WHERE id = ? AND tier != ?").bind(tier, order.user_id, tier));
  }
  await env.DB.batch(updates);
  return true;
}

// The Worker's own funnel events (owner-accounts.md, the selling-funnel
// rules): checkout_started, purchase, refund, checkout_error — identified
// only by a digest of the order id, never the raw order or a buyer identity.
const orderDigest = (orderId) => `${orderId.slice(0, 4)}…${sha256HexSync(orderId).slice(0, 12)}`;
function sha256HexSync(value) {
  // Deterministic, non-cryptographic digest for grouping funnel rows only.
  let h = 5381;
  const bytes = new TextEncoder().encode(String(value));
  for (const b of bytes) h = ((h * 33) ^ b) >>> 0;
  return h.toString(16).padStart(8, "0");
}

async function recordEvent(env, name, props, path = "/api/pay/checkout") {
  if (!env.DB) return;
  const merged = { ...(props ?? {}) };
  if (env.SHIPSITE_EVENT_VERSION) merged.site_version_id = env.SHIPSITE_EVENT_VERSION;
  try {
    await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, NULL)")
      .bind(`evs_${hex(8)}`, name, path, JSON.stringify(merged), new Date().toISOString())
      .run();
  } catch {
    /* an event store failure never fails the request it rides on */
  }
}

// Binds paid orders to the user who just signed in: guest checkouts addressed
// to their email, plus any order id the return page stowed in the claim
// cookie. The strongest claimed plan wins; owned or unsettled orders are left.
async function claimPaidOrders(env, userId, email, claimValue) {
  if (!env.DB) return false;
  const wanted = String(claimValue ?? "").split(",").filter((v) => /^ord_[0-9a-f]{24}$/.test(v));
  const found = [];
  try {
    for (const id of wanted) {
      const row = await env.DB.prepare("SELECT id, plan, user_id, status FROM orders WHERE id = ?").bind(id).first();
      if (row) found.push(row);
    }
    if (email) {
      const byEmail = await env.DB
        .prepare("SELECT id, plan, user_id, status FROM orders WHERE status = 'paid' AND user_id IS NULL AND buyer_email = ?")
        .bind(email)
        .all();
      found.push(...(byEmail.results ?? []));
    }
    const rank = { plus: 1, pro: 2 };
    const claimable = found.filter((r) => r.status === "paid" && !r.user_id && r.plan);
    let best = null;
    for (const r of claimable) {
      if (!best || (rank[r.plan] ?? 0) > (rank[best.plan] ?? 0)) best = r;
    }
    if (!best) return false;
    const batch = claimable.map((r) =>
      env.DB.prepare("UPDATE orders SET user_id = ?, updated_at = ? WHERE id = ? AND user_id IS NULL").bind(userId, Date.now(), r.id)
    );
    batch.push(env.DB.prepare("UPDATE users SET tier = ? WHERE id = ? AND tier != ?").bind(best.plan, userId, best.plan));
    await env.DB.batch(batch);
    return true;
  } catch {
    return false;
  }
}

// The intro coupon is for first-time customers only (payments contract): the
// checkout binds it only when neither this signed-in user nor this email has a
// paid order yet, so a returning buyer pays the regular price from the start.
async function hasPaidBefore(env, session) {
  if (!env.DB || !session) return false;
  const key = session.userId ?? session.email;
  if (!key) return false;
  const clause = session.userId ? "user_id = ?" : "buyer_email = ?";
  try {
    const row = await env.DB.prepare(`SELECT id FROM orders WHERE status = 'paid' AND ${clause} LIMIT 1`).bind(key).first();
    return Boolean(row);
  } catch {
    return true; // uncertain: charge the regular price rather than give the intro twice
  }
}

async function payCheckout(request, env) {
  const url = new URL(request.url);
  const plan = url.searchParams.get("plan");
  const period = url.searchParams.get("billing_period") === "annual" ? "annual" : url.searchParams.get("billing_period") === "monthly" ? "monthly" : null;
  const session = await getSession(request, env);
  if (!["plus", "pro"].includes(plan) || !period) return json({ error: "invalid_plan" }, 400);
  const creds = payCredentials(env);
  if (!creds) return json({ error: "waffo_not_connected" }, 503);
  const row = await tierLimits(env, plan);
  const productId = period === "annual" ? row?.product_annual_id : row?.product_monthly_id;
  if (!row?.monthly_price_cents || !productId) return json({ error: "waffo_not_connected" }, 503);
  const approvedCents = period === "annual" ? row.monthly_price_cents * 10 : row.monthly_price_cents;
  // The entry offer (pricing contract): Plus's first month at $1 instead of
  // $4 — the coupon is bound at checkout, so the hosted page charges $1 and
  // the settled total is $1. The full price stays the plan's recurring price;
  // the grant matches against the amount actually charged.
  const introCoupon = plan === "plus" && period === "monthly" && Boolean(row.intro_coupon_id) && !(await hasPaidBefore(env, session));
  const chargedCents = introCoupon ? 100 : approvedCents;
  const orderId = `ord_${hex(12)}`;
  await env.DB.prepare(
    "INSERT INTO orders (id, user_id, buyer_email, plan, billing_period, status, store_id, mode, amount_usd_cents, expected_charged_cents, currency, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'created', ?, ?, ?, ?, 'USD', ?, ?)"
  ).bind(orderId, session?.userId ?? null, session?.email ?? null, plan, period, env.WAFFO_STORE_ID ?? null, creds.mode, approvedCents, chargedCents, Date.now(), Date.now()).run();
  try {
    const client = waffoClient(creds);
    const checkout = await client.checkout.anonymous.create({
      productId,
      currency: "USD",
      buyerEmail: session.email,
      orderMerchantExternalId: orderId,
      ...(introCoupon ? { couponId: row.intro_coupon_id } : {}),
      metadata: {
        shipsite_project_id: env.SHIPSITE_PROJECT_ID,
        shipsite_tier_id: plan,
        shipsite_period: period,
      },
      successUrl: `${url.origin}/api/pay/return?order=${orderId}`,
    });
    if (!checkout?.checkoutUrl) throw new Error("no_checkout_url");
    await env.DB.prepare("UPDATE orders SET provider_session_id = ?, updated_at = ? WHERE id = ?")
      .bind(checkout.sessionId ?? null, Date.now(), orderId)
      .run();
    await recordEvent(env, "checkout_started", {
      provider: "waffo",
      mode: creds.mode,
      tier: plan,
      period,
      order_id: orderDigest(orderId),
      signed_in: Boolean(session),
    });
    return wantsHtml(request)
      ? redirect(checkout.checkoutUrl)
      : json({ redirect: checkout.checkoutUrl });
  } catch {
    await env.DB.prepare("UPDATE orders SET status = 'failed', updated_at = ? WHERE id = ?").bind(Date.now(), orderId).run();
    await recordEvent(env, "checkout_error", { tier: plan, period, order_id: orderDigest(orderId) });
    return json({ error: "waffo_not_connected" }, 503);
  }
}

const landing = (origin, result, headers) =>
  redirect(`${origin}/pricing/?checkout=${result}`, headers);

async function payReturn(request, env) {
  const url = new URL(request.url);
  const origin = url.origin;
  const orderId = url.searchParams.get("order") ?? "";
  if (!/^ord_[0-9a-f]{24}$/.test(orderId)) return landing(origin, "error");
  let order;
  try {
    order = await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(orderId).first();
  } catch {
    return landing(origin, "error");
  }
  if (!order || order.status === "paid") return landing(origin, order?.status === "paid" ? "complete" : "error");
  const session = await getSession(request, env);
  if (session && order.user_id && session.userId !== order.user_id) return landing(origin, "error");
  const creds = payCredentials(env);
  if (!creds) return landing(origin, "error");
  try {
    const client = waffoClient(creds);
    const found = await client.graphql.query({
      query: "query($store: String!, $ext: String!) { subscriptionOrders(storeId: $store, merchantExternalId: $ext, limit: 1) { id status totalAmount currency metadata } }",
      variables: { store: env.WAFFO_STORE_ID, ext: orderId },
    });
    const node = found?.data?.subscriptionOrders?.[0] ?? null;
    const status = String(node?.status ?? "").toLowerCase();
    const settled = status === "completed" || status === "paid" || status === "active";
    if (!settled) return landing(origin, "pending");
    const meta = node?.metadata ?? {};
    if (meta.shipsite_project_id && meta.shipsite_project_id !== env.SHIPSITE_PROJECT_ID) return landing(origin, "error");
    const tier = meta.shipsite_tier_id ?? order.plan;
    if (tier !== order.plan || !amountMatches(node?.totalAmount, order.expected_charged_cents ?? order.amount_usd_cents)) return landing(origin, "error");
    await grantPurchase(env, orderId, node.id, tier);
    await recordEvent(env, "purchase", {
      provider: "waffo",
      mode: creds.mode,
      tier,
      period: order.billing_period,
      order_id: orderDigest(orderId),
      signed_in: Boolean(session),
    });
    const outHeaders = new Headers();
    if (!session) outHeaders.append("Set-Cookie", cookie(CLAIM_COOKIE, orderId, 30 * 24 * 3600));
    return landing(origin, "complete", outHeaders);
  } catch {
    return landing(origin, "pending");
  }
}

const seenWebhookEvents = new Set();

async function payWebhook(request, env) {
  const raw = await request.text();
  let event;
  try {
    event = verifyWebhook(raw, request.headers.get("x-waffo-signature"));
  } catch {
    return json({ error: "invalid_signature" }, 400);
  }
  const type = String(event?.type ?? event?.eventType ?? "");
  const data = event?.data ?? {};
  const meta = data.metadata ?? data.order?.metadata ?? {};
  const dedupeId = `${type}:${data.eventId ?? event?.id ?? ""}`;
  if (seenWebhookEvents.has(dedupeId)) return json({ received: true });
  seenWebhookEvents.add(dedupeId);
  if (seenWebhookEvents.size > 5000) seenWebhookEvents.clear();
  if (meta.shipsite_project_id && env.SHIPSITE_PROJECT_ID && meta.shipsite_project_id !== env.SHIPSITE_PROJECT_ID) {
    return json({ received: true }); // another project's notification: acknowledge, no side effect
  }
  const orderId = data.orderMerchantExternalId ?? data.order?.merchantExternalId ?? meta.orderMerchantExternalId ?? null;
  const providerOrderId = data.orderId ?? data.order?.id ?? data.subscriptionId ?? null;
  try {
    if ((type === "OrderCompleted" || type === "SubscriptionActivated") && orderId) {
      const tier = meta.shipsite_tier_id;
      if (tier) {
        const order = await env.DB.prepare("SELECT amount_usd_cents, expected_charged_cents FROM orders WHERE id = ?").bind(orderId).first();
        if (order && !amountMatches(data.totalAmount ?? data.order?.totalAmount, order.expected_charged_cents ?? order.amount_usd_cents)) {
          return json({ received: true }); // settled amount disagrees with the approved one: ungranted
        }
        await grantPurchase(env, orderId, providerOrderId, tier);
      }
    } else if (type === "SubscriptionCanceled" || type === "RefundSucceeded") {
      if (orderId && env.DB) {
        const order = await env.DB.prepare("SELECT user_id, status FROM orders WHERE id = ? AND user_id IS NOT NULL").bind(orderId).first();
        if (order) {
          const updates = [env.DB.prepare("UPDATE users SET tier = 'free' WHERE id = ?").bind(order.user_id)];
          if (type === "RefundSucceeded" && order.status === "paid") {
            updates.push(env.DB.prepare("UPDATE orders SET status = 'refunded', updated_at = ? WHERE id = ?").bind(Date.now(), orderId));
          }
          await env.DB.batch(updates);
        }
      }
    }
  } catch { /* acknowledged: Waffo retries on failure of its own delivery, not ours */ }
  return json({ received: true });
}

async function payPortal(request, env) {
  const session = await getSession(request, env);
  if (!session) return json({ error: "sign_in_required" }, 401);
  const creds = payCredentials(env);
  if (!creds) return json({ error: "waffo_not_connected" }, 503);
  try {
    const client = waffoClient(creds);
    const { portalUrl } = await client.auth.createCustomerPortalLink({
      storeId: env.WAFFO_STORE_ID,
      buyerIdentity: `user_${session.userId}`,
    });
    if (!portalUrl) throw new Error("no_portal_url");
    return wantsHtml(request) ? redirect(portalUrl) : json({ redirect: portalUrl });
  } catch {
    return json({ error: "waffo_not_connected" }, 503);
  }
}

// --- Plan sync -------------------------------------------------------------

const syncCounts = new Map();

function syncAllowed(userId) {
  const day = new Date().toISOString().slice(0, 10);
  const entry = syncCounts.get(userId);
  if (!entry || entry.day !== day) {
    syncCounts.set(userId, { day, n: 1 });
    return true;
  }
  entry.n += 1;
  return entry.n <= 600;
}

async function syncGet(request, env) {
  const session = await getSession(request, env);
  if (!session) return json({ error: "sign_in_required" }, 401);
  if (session.tier === "free") return json({ error: "plan_required" }, 403);
  const rows = await env.DB.prepare("SELECT date, data, updated_at FROM plans WHERE user_id = ? ORDER BY date").bind(session.userId).all();
  const plans = (rows.results ?? []).map((r) => {
    let data;
    try { data = JSON.parse(r.data); } catch { data = {}; }
    return { date: r.date, data };
  });
  const syncedAt = (rows.results ?? []).reduce((max, r) => Math.max(max, r.updated_at), 0);
  return json({ plans, synced_at: syncedAt });
}

async function syncPut(request, env) {
  const session = await getSession(request, env);
  if (!session) return json({ error: "sign_in_required" }, 401);
  if (session.tier === "free") return json({ error: "plan_required" }, 403);
  if (!syncAllowed(session.userId)) return json({ error: "rate_limited" }, 429);
  let body;
  try { body = await request.json(); } catch { return json({ error: "invalid_payload" }, 400); }
  const plans = body?.plans;
  const valid = Array.isArray(plans) && plans.length > 0 && plans.length <= 500 &&
    plans.every((p) => /^\d{4}-\d{2}-\d{2}$/.test(String(p?.date ?? "")) && p?.data && typeof p.data === "object" && !Array.isArray(p.data));
  if (!valid) return json({ error: "invalid_payload" }, 400);
  const now = Date.now();
  const statement = env.DB.prepare(
    "INSERT INTO plans (user_id, date, data, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(user_id, date) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at"
  );
  await env.DB.batch(plans.slice(0, 100).map((p) => statement.bind(session.userId, p.date, JSON.stringify(p.data), now)));
  if (plans.length > 100) {
    for (let at = 100; at < plans.length; at += 100) {
      await env.DB.batch(plans.slice(at, at + 100).map((p) => statement.bind(session.userId, p.date, JSON.stringify(p.data), now)));
    }
  }
  return json({ saved: true, synced_at: now });
}

// --- Contact form ----------------------------------------------------------

const contactCounts = new Map();

function contactAllowed(visitor) {
  const now = Date.now();
  const hits = (contactCounts.get(visitor) ?? []).filter((at) => now - at < 3600_000);
  if (hits.length >= 5) {
    contactCounts.set(visitor, hits);
    return false;
  }
  hits.push(now);
  contactCounts.set(visitor, hits);
  return true;
}

async function contactPost(request, env) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "invalid_input" }, 400); }
  const email = String(body?.email ?? "").trim();
  const message = String(body?.message ?? "").trim();
  const name = String(body?.name ?? "").trim().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message || message.length > 5000) {
    return json({ error: "invalid_input" }, 400);
  }
  const visitor = request.headers.get("x-shipsite-qa-visit") ?? request.headers.get("CF-Connecting-IP") ?? "anon";
  if (!contactAllowed(visitor)) return json({ error: "rate_limited" }, 429);
  const id = `msg_${hex(8)}`;
  const path = String(body?.path ?? new URL(request.url).pathname).slice(0, 200);
  if (!env.DB) return json({ error: "storage_unavailable" }, 503);
  await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
    .bind(id, path, JSON.stringify({ name, email, message }), new Date().toISOString())
    .run();
  return json({ ok: true });
}

// The measurement kit posts single {name, path, props, sid} events; sid may be
// empty (aggregate mode, this site's mode: anonymous counting, no consent
// banner). Aggregate events carry no identifiers — the kit's client has already
// stripped sid/attempt/ref when it may not link — so the row keeps a NULL sid
// and nothing personal is stored; the privacy page's promise holds. A valid
// 16-hex sid (session mode, after consent) is stored with its row. Storing
// never fails the request.
async function eventsPost(request, env) {
  if (env.DB && request.method === "POST") {
    try {
      const body = await request.json();
      const sid = typeof body?.sid === "string" && /^[0-9a-f]{16}$/.test(body.sid) ? body.sid : null;
      const name = typeof body?.name === "string" && /^[a-z][a-z0-9_]{1,39}$/.test(body.name) ? body.name : "";
      if (name) {
        const props = body?.props && typeof body.props === "object" ? { ...body.props } : {};
        if (env.SHIPSITE_EVENT_VERSION) props.site_version_id = env.SHIPSITE_EVENT_VERSION;
        await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
          .bind(`evt_${hex(8)}`, String(body.name).slice(0, 100), String(body?.path ?? "").slice(0, 300), JSON.stringify(props), new Date().toISOString(), sid)
          .run();
      }
    } catch {
      /* a malformed or unstoreable event still answers ok */
    }
  }
  return json({ ok: true });
}

// --- Router ----------------------------------------------------------------

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "").toLowerCase() || "/";
  const method = request.method === "HEAD" ? "GET" : request.method;
  try {
    if (path === "/api/auth/config" && method === "GET") return await authConfig(env);
    if (path === "/api/auth/google/start" && method === "GET") return await authStart(request, env);
    if (path === "/api/auth/google/callback" && method === "GET") return await authCallback(request, env);
    if (path === "/api/auth/me" && method === "GET") return await authMe(request, env);
    if (path === "/api/auth/logout" && method === "POST") return await authLogout(request, env);
    if (path === "/api/pay/status" && method === "GET") return await payStatus(env);
    if (path === "/api/pay/plan" && method === "GET") return await payPlan(request, env);
    if (path === "/api/pay/checkout" && method === "GET") return await payCheckout(request, env);
    if (path === "/api/pay/return" && method === "GET") return await payReturn(request, env);
    if (path === "/api/pay/webhook" && method === "POST") return await payWebhook(request, env);
    if (path === "/api/pay/portal" && method === "GET") return await payPortal(request, env);
    if (path === "/api/sync" && method === "GET") return await syncGet(request, env);
    if (path === "/api/sync" && method === "PUT") return await syncPut(request, env);
    if (path === "/api/_site/contact" && method === "POST") return await contactPost(request, env);
    if (path === "/api/_site/events" && method === "POST") return await eventsPost(request, env);
    return json({ error: "not_found" }, 404);
  } catch (error) {
    console.error(`api-error:${path}: ${error?.message ?? error}`);
    return json({ error: "internal_error" }, 500);
  }
}

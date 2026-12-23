import login from "./login.html";
import styles from "./styles.css";

const ttl = 8 * 60 * 60;
const encoder = new TextEncoder();
const cookieName = "__Secure-sunny-control";
export const gamePaths = new Set([
  "/control/subwaymaster",
  "/control/swish",
  "/control/susinthegarden",
  "/control/triplesum",
]);
const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "same-origin",
  "Content-Security-Policy":
    "default-src 'none'; style-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
};

function response(status, body = null, extra = {}) {
  return new Response(body, { status, headers: { ...headers, ...extra } });
}

function redirect(value, age, destination = "/control") {
  return response(303, null, {
    Location: destination,
    "Set-Cookie": `${cookieName}=${value}; Path=/control; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict`,
  });
}

function decode(value) {
  return Uint8Array.from(
    atob(value.replaceAll("-", "+").replaceAll("_", "/")),
    (c) => c.charCodeAt(0),
  );
}

async function matches(password, verifier) {
  const [rounds, salt, expected, extra] = verifier.split(":");
  if (rounds !== "100000" || !salt || !expected || extra !== undefined)
    return false;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: decode(salt),
      iterations: 100000,
    },
    key,
    256,
  );
  const hash = decode(expected);
  return hash.length === 32 && crypto.subtle.timingSafeEqual(bits, hash);
}

async function validSession(request, key, now) {
  const pair = (request.headers.get("Cookie") || "")
    .split(";")
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith(cookieName + "="));
  if (!pair) return false;
  const token = pair.slice(cookieName.length + 1);
  const parts = /^(\d+)\.([a-f0-9-]{36})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!parts || Number(parts[1]) <= now || Number(parts[1]) > now + ttl)
    return false;
  return crypto.subtle.verify(
    "HMAC",
    key,
    decode(parts[3]),
    encoder.encode(parts[1] + "." + parts[2]),
  );
}

// Return null only for requests allowed through to the protected handler.
export async function controlAccess(request, env) {
  const url = new URL(request.url);
  const read = request.method === "GET" || request.method === "HEAD";
  if (read && url.pathname === "/control/styles.css") {
    return response(200, styles, { "Content-Type": "text/css; charset=utf-8" });
  }
  if (!read && request.headers.get("Origin") !== url.origin)
    return response(403);
  if (request.method === "POST" && url.pathname === "/control/logout")
    return redirect("", 0);
  if (
    !env.PASSWORD_VERIFIER ||
    !(env.SESSION_SECRET?.length >= 32) ||
    !env.LOGIN_LIMITER
  )
    return response(503);
  const now = Math.floor(Date.now() / 1000);
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(env.SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
  const html = { "Content-Type": "text/html; charset=utf-8" };
  const target =
    url.pathname === "/control/login"
      ? url.searchParams.get("next")
      : url.pathname;
  const destination = gamePaths.has(target) ? target : "/control";
  const loginPage =
    destination === "/control"
      ? login
      : login.replace(
          'action="/control/login"',
          'action="/control/login?next=' +
            encodeURIComponent(destination) +
            '"',
        );
  if (url.pathname === "/control/login" && request.method === "POST") {
    const limit = await env.LOGIN_LIMITER.limit({
      key: request.headers.get("CF-Connecting-IP") || "unknown",
    });
    if (!limit.success)
      return response(429, loginPage, { ...html, "Retry-After": "60" });
    if (
      request.headers.get("Content-Type")?.split(";")[0] !==
      "application/x-www-form-urlencoded"
    )
      return response(415);
    const length = Number(request.headers.get("Content-Length"));
    if (!length || length > 2048) return response(413);
    const password = new URLSearchParams(await request.text()).get("password");
    if (
      !password ||
      password.length > 128 ||
      !(await matches(password, env.PASSWORD_VERIFIER))
    ) {
      return response(
        401,
        loginPage.replace('aria-invalid="false"', 'aria-invalid="true"'),
        html,
      );
    }
    const payload = now + ttl + "." + crypto.randomUUID();
    const signature = await crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(payload),
    );
    const encoded = btoa(String.fromCharCode(...new Uint8Array(signature)))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replaceAll("=", "");
    const signedIn = redirect(payload + "." + encoded, ttl, destination);
    if (request.headers.get("X-Control-Reauth") === "1") {
      return response(204, null, { "Set-Cookie": signedIn.headers.get("Set-Cookie") });
    }
    return signedIn;
  }
  if (await validSession(request, key, now)) return null;
  if (
    read &&
    (gamePaths.has(url.pathname) ||
      ["/control", "/control/", "/control/login"].includes(url.pathname))
  ) {
    return response(200, loginPage, html);
  }
  return response(401);
}

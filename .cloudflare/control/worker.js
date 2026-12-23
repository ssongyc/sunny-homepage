import { DurableObject } from "cloudflare:workers";
import page from "./index.html";
import { controlAccess, gamePaths } from "./access.js";
import client from "./client.js";

const empty = { enabled: false, message: "", mode: "once", start: "", end: "" };
const headers = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy":
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};

function reply(status, extra = {}) {
  return new Response(null, { status, headers: { ...headers, ...extra } });
}

function validDay(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(value);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

function scheduleTime(value, isEnd = false) {
  if (validDay(value)) {
    // Date-only notices include the entire last day in Korea.
    return Date.parse(value + "T00:00:00+09:00") + (isEnd ? 86400000 : 0);
  }
  if (typeof value !== "string" || !validDay(value.slice(0, 10)) ||
      !/^T([01]\d|2[0-3]):[0-5]\d$/.test(value.slice(10))) return NaN;
  return Date.parse(value + ":00+09:00");
}

const languageKeys = ["ko", "en", "ja", "zhHans", "zhHant", "fr", "es", "de"];
// The editor receives this same table. Count the localized store link as displayed.
const noticeLimits = {
  ko: { main: 60, result: 50, update: "업데이트" },
  ja: { main: 60, result: 50, update: "アップデート" },
  zhHans: { main: 60, result: 50, update: "更新" },
  zhHant: { main: 60, result: 50, update: "更新" },
  en: { main: 110, result: 100, update: "Update" },
  fr: { main: 110, result: 100, update: "Mettez à jour" },
  es: { main: 110, result: 100, update: "Actualiza" },
  de: { main: 110, result: 100, update: "Aktualisiere" },
};
const subwayLimits = Object.fromEntries(
  Object.entries(noticeLimits).map(([key, { update }]) => {
    const cjk = ["ko", "ja", "zhHans", "zhHant"].includes(key);
    return [key, { main: cjk ? 80 : 150, result: cjk ? 70 : 130, update }];
  }),
);
const noticePolicies = {
  "subway-master": { mainLines: 2, resultLines: 2, limits: subwayLimits, mainFont: [10, 15] },
  default: { mainLines: 2, resultLines: 2, limits: noticeLimits },
};
const versionPattern = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;

function matchesVersion(target, latest, version) {
  if (target === "all") return true;
  if (!versionPattern.test(version) || !versionPattern.test(latest))
    return false;
  if (target === "latest") return latest === version;
  const current = latest.split(".").map(Number);
  const diff = version.split(".").map((v, i) => Number(v) - current[i]);
  return target === "previous" && diff.find((n) => n !== 0) < 0;
}

function publicFeed(state, screen, version, latest) {
  const item = (screen === "home" ? state : state.result)?.published;
  const none = { notice: null, refreshAfterMs: null };
  if (
    !item?.enabled ||
    !item.messages ||
    !matchesVersion(item.version, latest, version)
  )
    return none;
  let refreshAfterMs = null;
  if (item.mode === "range" || item.mode === "rangeOnce") {
    const now = Date.now();
    const start = scheduleTime(item.start);
    const end = scheduleTime(item.end, true);
    if (!(start < end)) return none;
    if (now < start) return { ...none, refreshAfterMs: start - now };
    if (now >= end) return none;
    refreshAfterMs = end - now;
  }
  return {
    notice: item.messages,
    maxFontSize: item.maxFontSize,
    minFontSize: item.minFontSize,
    bold: item.bold,
    semiBold: item.semiBold,
    fontColor: item.fontColor,
    boxColor: item.boxColor,
    refreshAfterMs,
    id: item.id,
    once: item.mode === "once" || item.mode === "rangeOnce",
  };
}

function readDraft(input, home, policy) {
  const { minFontSize, maxFontSize } = input;
  if (input.bold !== undefined && typeof input.bold !== "boolean") return null;
  if (input.semiBold !== undefined && typeof input.semiBold !== "boolean") return null;
  if (input.bold && input.semiBold) return null;
  for (const color of [input.fontColor, input.boxColor === "none" ? undefined : input.boxColor]) {
    if (color !== undefined && (typeof color !== "string" || !/^#[0-9a-f]{6}$/i.test(color)))
      return null;
  }
  const [lower, upper] = (home && policy.mainFont) || [1, 100];
  for (const size of [minFontSize, maxFontSize]) {
    if (size !== undefined && (typeof size !== "number" || !Number.isInteger(size * 2) || size < lower || size > upper))
      return null;
  }
  if (minFontSize !== undefined && maxFontSize !== undefined && minFontSize > maxFontSize)
    return null;
  const messages = {};
  if (
    !input.messages ||
    typeof input.messages !== "object" ||
    Array.isArray(input.messages)
  )
    return null;
  for (const key of languageKeys) {
    let text = input.messages[key] ?? "";
    if (typeof text !== "string") return null;
    const limits = policy.limits[key];
    text = text.replace(/\r\n?/g, "\n").normalize("NFC");
    if (
      Array.from(text.replace("{update}", limits.update)).length >
      (home ? limits.main : limits.result)
    )
      return null;
    if (
      text.split("\n").length >
        (home ? policy.mainLines : policy.resultLines) ||
      text.split("{update}").length > 2 ||
      /[\u202a-\u202e\u2066-\u2069]/u.test(text)
    )
      return null;
    if (text.trim()) messages[key] = text.trim();
  }
  const message = Object.values(messages).join("\n");
  const { enabled, mode, start, end } = input;
  if (
    typeof enabled !== "boolean" ||
    !["once", "range", "rangeOnce", "continuous"].includes(mode)
  )
    return null;
  const range = mode === "range" || mode === "rangeOnce";
  const startTime = scheduleTime(start);
  const endTime = scheduleTime(end, true);
  if (
    range &&
    enabled &&
    message.trim() &&
    !(startTime < endTime)
  )
    return null;
  return {
    messages,
    maxFontSize,
    minFontSize,
    bold: input.bold,
    semiBold: input.semiBold,
    fontColor: input.fontColor,
    boxColor: input.boxColor,
    enabled,
    message,
    mode,
    start: range && Number.isFinite(startTime) ? start : "",
    end: range && Number.isFinite(endTime) ? end : "",
  };
}

function currentNotice(notice, now) {
  if (!notice?.enabled || !notice.messages || !notice.message.trim())
    return null;
  const dated = notice.mode === "range" || notice.mode === "rangeOnce";
  if (dated && !(scheduleTime(notice.start) <= now && now < scheduleTime(notice.end, true))) return null;
  return notice;
}

const targets = ["latest", "previous", "all"];

// The last saved draft and the live notice can target different builds.
function splitBoard(old) {
  if (old.builds) return old;
  const builds = Object.fromEntries(
    targets.map((target) => [
      target,
      {
        draft: empty,
        published: null,
        result: { draft: empty, published: null },
      },
    ]),
  );
  const board = {
    builds,
    revision: old.revision,
    latest: old.latest ?? "",
    liveLatest: "",
    audience: "split",
  };
  for (const key of ["home", "result"]) {
    const source = key === "home" ? old : old.result;
    if (!source) continue;
    const slot = (target) =>
      key === "home" ? builds[target] : builds[target].result;
    const draft = slot(old.version ?? "all");
    draft.draft = source.draft;
    draft.legacyDraft = source.legacyDraft;
    const item = source.published;
    const live = item ? slot(item.version) : draft;
    live.lastMessage = source.lastMessage;
    if (item) {
      live.published = item;
      board.audience = item.version === "all" ? "all" : "split";
      board.liveLatest = item.latest ?? "";
    }
  }
  if (!board.latest) board.latest = board.liveLatest;
  return board;
}

function adminResponse(state) {
  const now = Date.now();
  for (const build of Object.values(state.builds)) {
    build.active = [build.published, build.result.published].some((notice) =>
      currentNotice(notice, now),
    );
  }
  return Response.json(state, { headers });
}

export class NoticeBoard extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS board (id INTEGER PRIMARY KEY, state TEXT NOT NULL)",
    );
  }

  // Synchronous reads and writes keep revision checks atomic across admin tabs.
  current() {
    const [row] = this.sql
      .exec("SELECT state FROM board WHERE id = 1")
      .toArray();
    return splitBoard(
      row ? JSON.parse(row.state) : { revision: 0, draft: empty },
    );
  }

  feed(screen, version) {
    const board = this.current();
    const target =
      board.audience === "all"
        ? "all"
        : version === board.liveLatest
          ? "latest"
          : "previous";
    return publicFeed(board.builds[target], screen, version, board.liveLatest);
  }

  update(input, game) {
    const policy = noticePolicies[game] ?? noticePolicies.default;
    const board = this.current();
    if (input.revision !== board.revision) return { status: 409 };
    const deleting = input.action === "delete";
    const version = input.version;
    if (version !== "latest" && version !== "previous") return { status: 400 };
    const state = board.builds[version];
    if (input.action === "cancel") {
      // Shared legacy posts need a boundary before one audience can be withdrawn.
      if (board.audience === "all") {
        if (typeof input.latest !== "string" || !versionPattern.test(input.latest))
          return { status: 400 };
        const other = version === "latest" ? "previous" : "latest";
        const shared = board.builds.all;
        const remaining = board.builds[other];
        for (const [source, keep, stop] of [
          [shared, remaining, state],
          [shared.result, remaining.result, state.result],
        ]) {
          const post = source.published;
          if (!post) continue;
          keep.published = { ...post, version: other };
          keep.lastMessage = stop.lastMessage = post.message;
          source.published = null;
        }
        board.latest = board.liveLatest = input.latest;
        board.audience = "split";
      }
      for (const slot of [state, state.result]) {
        if (slot.published) slot.lastMessage = slot.published.message;
        slot.published = null;
      }
      return this.#persist(board);
    }
    if (
      !deleting &&
      (typeof input.latest !== "string" || !versionPattern.test(input.latest))
    )
      return { status: 400 };
    if (!deleting) board.latest = input.latest;
    for (const [slot, data] of [
      [state, input],
      [state.result, input.result],
    ]) {
      const draft = deleting
        ? empty
        : readDraft(data ?? {}, slot === state, policy);
      if (!draft) return { status: 400 };
      if (deleting) delete slot.legacyDraft;
      else if (!slot.draft?.messages && slot.draft?.message)
        slot.legacyDraft = slot.draft.message;
      // Retain the last published text across edits and withdrawals, never a draft.
      slot.lastMessage ??= slot.published?.message ?? "";
      if (deleting) slot.lastMessage = "";
      if (!draft.enabled || !draft.message) {
        slot.published = null;
      } else if (input.action === "start") {
        slot.published = { ...draft, version, id: crypto.randomUUID() };
        slot.lastMessage = draft.message;
      }
      slot.draft = draft;
    }
    if (input.action === "start") {
      if (!state.published && !state.result.published) return { status: 400 };
      board.audience = "split";
      board.liveLatest = board.latest;
      // Retire a legacy shared publication only when a targeted one starts.
      board.builds.all.published = null;
      board.builds.all.result.published = null;
    }
    return this.#persist(board);
  }

  #persist(board) {
    board.revision++;
    this.sql.exec(
      "INSERT OR REPLACE INTO board VALUES (1, ?)",
      JSON.stringify(board),
    );
    return { state: board };
  }
}

const assets = new Map([
  ["/control", [page, "text/html"]],
  ["/control/", [page, "text/html"]],
  [
    "/control/client.js",
    [
      "const noticePolicies = " +
        JSON.stringify(noticePolicies) +
        ";\n" +
        client,
      "text/javascript",
    ],
  ],
]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (
      url.protocol !== "https:" &&
      !["localhost", "127.0.0.1"].includes(url.hostname)
    ) {
      url.protocol = "https:";
      return Response.redirect(url.href, 308);
    }
    const route =
      /^\/control\/(public|api)\/(subway-master|swish|sus-in-the-garden|triple-sum-2)$/.exec(
        url.pathname,
      );
    if (route?.[1] === "public" && request.method === "GET") {
      const screen = url.searchParams.get("screen") ?? "home";
      if (!["home", "result"].includes(screen)) return reply(400);
      const version = url.searchParams.get("appVersion") ?? "";
      const feed = await env.NOTICES.getByName(route[2]).feed(screen, version);
      if (route[2] === "subway-master" && feed.notice) {
        const policy = noticePolicies["subway-master"];
        const section = screen === "home" ? "main" : "result";
        feed.maxCharacters = Object.fromEntries(
          languageKeys.map((key) => [key, policy.limits[key][section]]),
        );
        if (screen === "home") {
          const [lower, upper] = policy.mainFont;
          const clamp = (size) => Math.min(upper, Math.max(lower, size));
          feed.minFontSize = clamp(feed.minFontSize ?? lower);
          feed.maxFontSize = clamp(feed.maxFontSize ?? upper);
        }
      }
      return Response.json(feed, {
        headers: { ...headers, "Access-Control-Allow-Origin": "*" },
      });
    }
    const denied = await controlAccess(request, env);
    if (denied) return denied;
    const assetPath = gamePaths.has(url.pathname) ? "/control" : url.pathname;
    if (assets.has(assetPath) && request.method === "GET") {
      const [body, type] = assets.get(assetPath);
      return new Response(body, {
        headers: { ...headers, "Content-Type": type + "; charset=utf-8" },
      });
    }
    if (route?.[1] !== "api") return reply(404);
    const board = env.NOTICES.getByName(route[2]);
    if (request.method === "GET") return adminResponse(await board.current());
    if (request.method !== "POST") return reply(405);
    if (
      request.headers.get("Origin") !== url.origin ||
      request.headers.get("Content-Type") !== "application/json"
    )
      return reply(403);
    if (Number(request.headers.get("Content-Length")) > 65536)
      return reply(413);
    let input;
    try {
      input = await request.json();
    } catch {
      return reply(400);
    }
    if (!["start", "save", "delete", "cancel"].includes(input?.action)) return reply(400);
    const result = await board.update(input, route[2]);
    return result.status ? reply(result.status) : adminResponse(result.state);
  },
};

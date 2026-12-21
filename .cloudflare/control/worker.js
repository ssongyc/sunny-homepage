import { DurableObject } from 'cloudflare:workers';
import page from './index.html';
import styles from './styles.css';
import client from './client.js';

const empty = { enabled: true, message: '', mode: 'once', start: '', end: '' };
const headers = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
};

function reply(status, extra = {}) {
  return new Response(null, { status, headers: { ...headers, ...extra } });
}

function validDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function readDraft(input) {
  const { enabled, message, mode, start, end } = input;
  if (typeof enabled !== 'boolean' || typeof message !== 'string' ||
      message.length > 4000 || !['once', 'range', 'rangeOnce', 'continuous'].includes(mode)) return null;
  const range = mode === 'range' || mode === 'rangeOnce';
  if (range && enabled && message.trim() &&
      (!validDay(start) || !validDay(end) || end < start)) return null;
  return { enabled, message: message.trim(), mode,
    start: range && validDay(start) ? start : '',
    end: range && validDay(end) ? end : '' };
}

function currentNotice(notice, today) {
  if (!notice?.enabled || !notice.message.trim()) return null;
  const dated = notice.mode === 'range' || notice.mode === 'rangeOnce';
  if (dated && (today < notice.start || today > notice.end)) return null;
  return notice;
}

function koreaDay() {
  return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
}

function adminResponse(state) {
  const today = koreaDay();
  const active = [state.published, state.result?.published].some(notice => currentNotice(notice, today));
  return Response.json({ ...state, active }, { headers });
}

export class NoticeBoard extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS board (id INTEGER PRIMARY KEY, state TEXT NOT NULL)');
  }

  // Synchronous reads and writes keep revision checks atomic across admin tabs.
  current() {
    const [row] = this.sql.exec('SELECT state FROM board WHERE id = 1').toArray();
    return row ? JSON.parse(row.state) : { revision: 0, draft: empty, published: null };
  }

  active() {
    return currentNotice(this.current().published, koreaDay());
  }

  update(input) {
    const state = this.current();
    if (input.revision !== state.revision) return { status: 409 };
    const deleting = input.action === 'delete';
    const version = deleting ? 'all' : input.version;
    if (!['all', 'latest', 'previous'].includes(version)) return { status: 400 };
    state.version = version;
    state.result ??= { draft: empty, published: null };
    for (const [slot, data] of [[state, input], [state.result, input.result]]) {
      const draft = deleting ? empty : readDraft(data ?? {});
      if (!draft) return { status: 400 };
      // Retain the last published text across edits and withdrawals, never a draft.
      slot.lastMessage ??= slot.published?.message ?? '';
      if (deleting) slot.lastMessage = '';
      if (!draft.enabled || !draft.message) {
        slot.published = null;
      } else if (input.action === 'start') {
        slot.published = { ...draft, version, id: crypto.randomUUID() };
        slot.lastMessage = draft.message;
      }
      slot.draft = draft;
    }
    state.revision++;
    this.sql.exec('INSERT OR REPLACE INTO board VALUES (1, ?)', JSON.stringify(state));
    return { state };
  }
}

const assets = new Map([
  ['/control', [page, 'text/html']],
  ['/control/', [page, 'text/html']],
  ['/control/styles.css', [styles, 'text/css']],
  ['/control/client.js', [client, 'text/javascript']]
]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname)) {
      url.protocol = 'https:';
      return Response.redirect(url.href, 308);
    }
    if (url.pathname === '/control/public/subway-master' && request.method === 'GET') {
      return Response.json({ notice: await env.NOTICES.getByName('subway-master').active() }, { headers });
    }
    if (!env.CONTROL_PASSWORD) return reply(503);
    const auth = request.headers.get('Authorization') || '';
    const encoder = new TextEncoder();
    const expected = encoder.encode('Basic ' + btoa('admin:' + env.CONTROL_PASSWORD));
    const given = encoder.encode(auth);
    if (given.length !== expected.length || !crypto.subtle.timingSafeEqual(given, expected)) {
      const key = request.headers.get('CF-Connecting-IP') || 'local';
      if (!(await env.LOGIN_LIMITER.limit({ key })).success) return reply(429);
      return reply(401, { 'WWW-Authenticate': 'Basic realm="Sunny Innovation Lab"' });
    }
    if (assets.has(url.pathname) && request.method === 'GET') {
      const [body, type] = assets.get(url.pathname);
      return new Response(body, { headers: { ...headers, 'Content-Type': type + '; charset=utf-8' } });
    }
    const route = /^\/control\/api\/(subway-master|swish|sus-in-the-garden)$/.exec(url.pathname);
    if (!route) return reply(404);
    const board = env.NOTICES.getByName(route[1]);
    if (request.method === 'GET') return adminResponse(await board.current());
    if (request.method !== 'POST') return reply(405);
    if (request.headers.get('Origin') !== url.origin ||
        request.headers.get('Content-Type') !== 'application/json') return reply(403);
    if (Number(request.headers.get('Content-Length')) > 65536) return reply(413);
    let input;
    try { input = await request.json(); } catch { return reply(400); }
    if (!['start', 'save', 'delete'].includes(input?.action)) return reply(400);
    const result = await board.update(input);
    return result.status ? reply(result.status) : adminResponse(result.state);
  }
};

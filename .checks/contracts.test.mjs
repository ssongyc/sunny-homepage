import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { SoundOrder } from "../.cloudflare/sounds/order.js";

const tagSource = readFileSync(
  new URL("../analytics.js", import.meta.url),
  "utf8",
);
const measurementId = "G-3N6GJT6LFE";

test("GA4 is disabled outside the canonical production host", () => {
  for (const hostname of [
    "",
    "localhost",
    "ssongyc.github.io",
    "www.sunnyinnolab.com",
  ]) {
    const window = {};
    runInNewContext(tagSource, { location: { hostname }, window });
    assert.equal(window[`ga-disable-${measurementId}`], true, hostname);
    assert.equal(window.dataLayer, undefined, hostname);
  }
});

test("the canonical host queues GA4 config and creates the expected loader", () => {
  const window = {};
  const scripts = [];
  const document = {
    createElement: (name) => ({ name, addEventListener() {} }),
    head: { appendChild: (script) => scripts.push(script) },
    addEventListener() {},
    querySelectorAll: () => [],
  };
  runInNewContext(tagSource, {
    location: { hostname: "sunnyinnolab.com" },
    window,
    document,
    IntersectionObserver: class {},
  });
  assert.equal(window[`ga-disable-${measurementId}`], false);
  const [consent, init, config] = window.dataLayer;
  assert.deepEqual(structuredClone([...consent]), [
    "consent",
    "default",
    { analytics_storage: "granted" },
  ]);
  assert.equal(init[0], "js");
  assert.deepEqual([...config], ["config", measurementId]);
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].name, "script");
  assert.equal(
    scripts[0].src,
    `https://www.googletagmanager.com/gtag/js?id=${measurementId}`,
  );
});

test("Sounds ordering persists a valid update and rejects a stale version", async () => {
  const records = new Map();
  const storage = {
    get: async (key) => records.get(key),
    put: async (key, value) => {
      records.set(key, value);
    },
    transaction: (update) => update(storage),
  };
  const order = new SoundOrder({ storage });
  const scope = "bgm/subway-master";
  const url = `https://order.internal/${scope}`;
  const get = async () => (await order.fetch(new Request(url))).json();
  const save = (keys, version) =>
    order.fetch(
      new Request(url, {
        method: "POST",
        body: JSON.stringify({ keys, version }),
      }),
    );

  assert.deepEqual(await get(), { keys: [], version: 0 });
  const keys = [`${scope}/second`, `${scope}/first`];
  const saved = await save(keys, 0);
  assert.equal(saved.status, 200);
  assert.deepEqual(await saved.json(), { keys, version: 1 });
  const stale = await save([...keys].reverse(), 0);
  assert.equal(stale.status, 409);
  assert.deepEqual(await stale.json(), { error: "order_conflict" });
  assert.deepEqual(await get(), { keys, version: 1 });
});

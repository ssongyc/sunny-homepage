import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const source = (file) =>
  readFileSync(
    new URL("../.cloudflare/control/" + file, import.meta.url),
    "utf8",
  );

// Supply the Worker bindings locally. No Cloudflare storage, credentials or network.
const worker = source("worker.js")
  .replace(/^import .*$/gm, "")
  .replace("export class NoticeBoard", "class NoticeBoard")
  .replace("export default", "const api =");
const { api, NoticeBoard } = runInNewContext(
  worker + "\n({ api, NoticeBoard })",
  {
    DurableObject: class {},
    URL,
    Response,
    crypto,
    page: source("index.html"),
    client: source("client.js"),
    gamePaths: new Set(),
    controlAccess: () => null,
  },
);

test("notice editor and save API enforce language and line limits by game", async () => {
  const origin = "https://localhost";
  const env = { NOTICES: { getByName: () => board } };
  const board = new NoticeBoard(
    { storage: { sql: { exec: () => ({ toArray: () => [] }) } } },
    env,
  );
  const script = await (
    await api.fetch(new Request(origin + "/control/client.js"), env)
  ).text();
  const policies = runInNewContext(script.split("\n")[0] + "\nnoticePolicies");
  for (const game of [
    "triple-sum-2",
    "subway-master",
    "swish",
    "sus-in-the-garden",
  ]) {
    const rules = policies[game] ?? policies.default;
    for (const key of [
      "ko",
      "ja",
      "zhHans",
      "zhHant",
      "en",
      "fr",
      "es",
      "de",
    ]) {
      const latin = ["en", "fr", "es", "de"].includes(key);
      for (const section of ["main", "result"]) {
        const home = section === "main";
        const [main, result] =
          game === "subway-master"
            ? latin
              ? [150, 130]
              : [80, 70]
            : latin
              ? [110, 100]
              : [60, 50];
        const limit = home ? main : result;
        const lines = 2;
        assert.equal(rules.limits[key][section], limit);
        assert.equal(rules[section + "Lines"], lines);
        const text =
          "🎉e\u0301" +
          "x".repeat(limit - rules.limits[key].update.length - 2) +
          "{update}";
        for (const [value, status, font] of [
          [text, 200],
          [text, 200, { minFontSize: 10, maxFontSize: 15 }],
          [text, 200, { minFontSize: 10.5, maxFontSize: 14.5 }],
          [text, home && game === "subway-master" ? 400 : 200, { minFontSize: 9.5 }],
          [text, home && game === "subway-master" ? 400 : 200, { maxFontSize: 15.5 }],
          [text + "x", 400],
          ["x\n".repeat(lines - 1) + "x", 200],
          ["x\n".repeat(lines) + "x", 400],
          ["{update}{update}", 400],
        ]) {
          const empty = { enabled: true, mode: "continuous", messages: {} };
          const draft = { ...empty, ...font, messages: { [key]: value } };
          const body = {
            action: "save",
            version: "latest",
            revision: 0,
            latest: "1.3.11",
            ...(home ? draft : empty),
            result: home ? empty : draft,
          };
          const request = new Request(origin + "/control/api/" + game, {
            method: "POST",
            headers: { Origin: origin, "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          assert.equal(
            (await api.fetch(request, env)).status,
            status,
            [game, key, section, value].join(" "),
          );
        }
      }
    }
  }
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server/app.js";
import { contentFor } from "../server/game.js";
import type { GameView } from "../src/types.js";

test("sessão persistente, concorrência, validação e meia-noite pela API real", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ani-test-"));
  const dbPath = join(dir, "game.sqlite");
  let time = new Date("2026-11-04T02:59:59Z");
  const app = createApp({ dbPath, now: () => time });
  await new Promise<void>((r) => app.server.listen(0, "127.0.0.1", r));
  const address = app.server.address();
  assert.ok(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}`;
  let cookie = "";
  const get = async () => {
    const r = await fetch(base + "/api/game", { headers: { cookie } });
    if (r.headers.get("set-cookie"))
      cookie = r.headers.get("set-cookie")!.split(";")[0];
    return (await r.json()) as GameView;
  };
  const post = async (
    game: GameView,
    action: string,
    answer = "",
    path = "/api/action",
  ) =>
    fetch(base + path, {
      method: "POST",
      headers: { cookie, origin: base, "Content-Type": "application/json" },
      body: JSON.stringify({
        date: game.date,
        version: game.version,
        action,
        answer,
        points: 99999,
      }),
    });
  let saved: GameView;
  try {
    const game = await get();
    assert.equal(game.clues.length, 1);
    assert.equal(game.answer, undefined);
    assert.equal((await get()).number, game.number);
    assert.equal((await (await post(game, "guess", " ")).json()).version, 0);
    const requests = await Promise.all([
      post(game, "guess", "errado"),
      post(game, "guess", "errado"),
    ]);
    assert.deepEqual(requests.map((r) => r.status).sort(), [200, 409]);
    let current = await get();
    assert.equal(current.clues.length, 2);
    assert.equal(current.version, 1);
    const content = contentFor(current.number);
    for (const clue of content.clues.slice(2))
      assert.ok(!JSON.stringify(current).includes(clue));
    assert.equal((await post(current, "guess", "x".repeat(201))).status, 400);
    assert.equal((await post(current, "desconhecido")).status, 400);
    assert.equal(
      (
        await fetch(base + "/api/action", {
          method: "POST",
          headers: { cookie, "Content-Type": "application/json" },
          body: "{}",
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(base + "/api/action", {
          method: "POST",
          headers: {
            cookie,
            origin: "https://evil.example",
            "Content-Type": "application/json",
          },
          body: "{}",
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(base + "/api/action", {
          method: "POST",
          headers: { cookie, origin: base, "Content-Type": "application/json" },
          body: "not-json",
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await fetch(base + "/api/action", {
          method: "POST",
          headers: { cookie, origin: base, "Content-Type": "application/json" },
          body: JSON.stringify({ value: "x".repeat(5000) }),
        })
      ).status,
      400,
    );
    for (const invalid of ["null", "[]", "true"]) {
      const response = await fetch(base + "/api/action", {
        method: "POST",
        headers: { cookie, origin: base, "Content-Type": "application/json" },
        body: invalid,
      });
      assert.equal(response.status, 400);
    }
    const badOrigin = await fetch(base + "/api/action", {
      method: "POST",
      headers: {
        cookie,
        origin: "invalid-url",
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    assert.equal(badOrigin.status, 403);
    time = new Date("2026-11-04T03:00:00Z");
    current = await get();
    assert.equal(current.date, "2026-11-03");
    assert.equal(current.today, "2026-11-04");
    const result = (await (
      await post(current, "guess", content.answer)
    ).json()) as GameView;
    assert.equal(result.points, 80);
    assert.equal(result.status, "won");
    assert.equal(result.answer, content.answer);
    assert.equal(
      (await (await post(result, "guess", "errado")).json()).points,
      80,
    );
    const next = (await (
      await post(result, "today", "", "/api/today")
    ).json()) as GameView;
    assert.equal(next.date, "2026-11-04");
    assert.equal(next.version, 0);
    assert.equal(next.answer, undefined);
    saved = next;
  } finally {
    await new Promise<void>((r, j) =>
      app.server.close((e) => (e ? j(e) : r())),
    );
    app.db.close();
  }
  // Nova instância reabre o mesmo banco e mantém o cookie/progresso.
  const reopened = createApp({ dbPath, now: () => time });
  await new Promise<void>((r) => reopened.server.listen(0, "127.0.0.1", r));
  try {
    const a = reopened.server.address();
    assert.ok(a && typeof a !== "string");
    const data = await (
      await fetch(`http://127.0.0.1:${a.port}/api/game`, {
        headers: { cookie },
      })
    ).json();
    assert.deepEqual(data, saved!);
  } finally {
    await new Promise<void>((r) => reopened.server.close(() => r()));
    reopened.db.close();
    rmSync(dir, { recursive: true });
  }
});

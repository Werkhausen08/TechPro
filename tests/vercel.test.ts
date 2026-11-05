import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { readFileSync } from "node:fs";
import { Readable } from "node:stream";
import { createVercelHandler } from "../server/vercel-handler.js";
import { createApiHandler } from "../server/http-api.js";
import { createGame, contentFor } from "../server/game.js";
import type { GameView } from "../src/types.js";

test("Vercel: sessão segura persiste entre instâncias e a regra continua no servidor", async () => {
  const secret = randomBytes(32).toString("hex");
  let time = new Date("2026-11-04T02:59:59Z");
  const make = () => createVercelHandler(secret, () => time);
  let handler = make();
  const server = createServer((req, res) => void handler(req, res));
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}`;
  let cookie = "";
  const send = async (action?: string, game?: GameView, answer = "") => {
    const response = await fetch(
      base +
        (action === "today"
          ? "/api/today"
          : action
            ? "/api/action"
            : "/api/game"),
      {
        method: action ? "POST" : "GET",
        headers: { cookie, origin: base, "Content-Type": "application/json" },
        ...(action
          ? {
              body: JSON.stringify({
                action,
                answer,
                date: game!.date,
                version: game!.version,
                points: 99999,
              }),
            }
          : {}),
      },
    );
    const set = response.headers.get("set-cookie");
    if (set) {
      assert.match(set, /HttpOnly/);
      assert.match(set, /Secure/);
      assert.match(set, /SameSite=Strict/);
      cookie = set.split(";")[0];
    }
    assert.match(response.headers.get("cache-control")!, /no-store/);
    return { response, game: (await response.json()) as GameView };
  };
  try {
    let { game } = await send();
    const originalCookie = cookie;
    const content = contentFor(game.number);
    assert.equal(game.answer, undefined);
    assert.equal(game.clues.length, 1);
    assert.ok(!cookie.includes(content.id));
    assert.ok(!cookie.includes(content.answer));
    assert.ok(!JSON.stringify(game).includes(content.clues[1]));
    handler = make(); // Cold start: nada depende de memória ou arquivo local.
    assert.deepEqual((await send()).game, game);
    game = (await send("reveal", game)).game;
    assert.equal(game.clues.length, 2);
    handler = make();
    assert.deepEqual((await send()).game, game);
    time = new Date("2026-11-04T03:00:00Z");
    game = (await send()).game;
    assert.equal(game.date, "2026-11-03");
    assert.equal(game.today, "2026-11-04");
    game = (
      await send("guess", game, "  " + content.answer.toUpperCase() + "  ")
    ).game;
    assert.equal(game.status, "won");
    assert.equal(game.points, 80);
    assert.equal(game.answer, content.answer);
    assert.equal((await send("guess", game, "errado")).game.points, 80);
    game = (await send("today", game)).game;
    assert.equal(game.date, "2026-11-04");
    assert.equal(game.status, "playing");
    // Versão velha com cookie atual não consome outra oportunidade.
    const stale = { ...game, version: game.version + 100 };
    const result = await send("guess", stale, "errado");
    assert.equal(result.response.status, 409);
    // Um bit alterado não pode forjar pontuação nem revelar pistas; gera uma sessão nova.
    cookie =
      originalCookie.slice(0, 30) +
      (originalCookie[30] === "A" ? "B" : "A") +
      originalCookie.slice(31);
    const recovered = (await send()).game;
    assert.equal(recovered.version, 0);
    assert.equal(recovered.clues.length, 1);
    assert.equal(recovered.answer, undefined);
    // Expiração é verificada pelo servidor, não só pelo navegador.
    cookie = originalCookie;
    time = new Date("2028-01-01T12:00:00Z");
    assert.equal((await send()).game.date, "2028-01-01");
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
  }
});

test("Vercel: sem segredo falha de forma explícita, sem divulgar valor", async () => {
  for (const secret of [undefined, "curto"]) {
    const server = createServer(createVercelHandler(secret));
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    try {
      const address = server.address();
      assert.ok(address && typeof address !== "string");
      const response = await fetch(`http://127.0.0.1:${address.port}/api/game`);
      assert.equal(response.status, 503);
      const body = await response.text();
      assert.ok(body.includes("SESSION_SECRET"));
      assert.ok(!body.includes("curto"));
    } finally {
      await new Promise<void>((r) => server.close(() => r()));
    }
  }
});

test("API aceita corpo já processado da Vercel e Unicode dividido no stream", async () => {
  const requests: unknown[] = [];
  const number = 1; // Naruto; alias com ū é dividido em bytes abaixo.
  for (const processed of [
    {
      action: "guess",
      answer: "Naruto Shippūden",
      date: "2026-01-01",
      version: 0,
    },
    JSON.stringify({
      action: "guess",
      answer: "Naruto Shippūden",
      date: "2026-01-01",
      version: 0,
    }),
    undefined,
  ]) {
    let game = createGame("2026-01-01");
    assert.equal(game.number, number);
    const api = createApiHandler(
      {
        load() {
          return {
            game,
            save(next) {
              game = next;
            },
          };
        },
      },
      () => new Date("2026-01-01T12:00:00Z"),
    );
    const value = Buffer.from(
      JSON.stringify({
        action: "guess",
        answer: "Naruto Shippūden",
        date: "2026-01-01",
        version: 0,
      }),
    );
    // Um byte por chunk também quebra os caracteres multibyte.
    const req = Readable.from(
      [...value].map((byte) => Buffer.from([byte])),
    ) as unknown as IncomingMessage & { body?: unknown };
    req.url = "/api/action";
    req.method = "POST";
    req.headers = {
      host: "test.local",
      origin: "https://test.local",
      "content-type": "application/json",
    };
    if (processed !== undefined) req.body = processed;
    let code = 0;
    const res = {
      writeHead(status: number) {
        code = status;
      },
      end(text: string) {
        requests.push(JSON.parse(text));
      },
    } as unknown as ServerResponse;
    await api(req, res);
    assert.equal(code, 200);
    assert.equal(game.status, "won");
  }
  assert.equal(requests.length, 3);
});

test("configuração Vercel mantém catálogo privado e entradas sem SQLite", () => {
  const config = JSON.parse(readFileSync("vercel.json", "utf8"));
  assert.equal(config.outputDirectory, "dist");
  assert.equal(config.framework, "vite");
  for (const name of ["game", "action", "today"])
    assert.ok(
      readFileSync(`api/${name}.ts`, "utf8").includes("vercel-handler"),
    );
  assert.ok(
    !readFileSync("server/vercel-handler.ts", "utf8").includes("node:sqlite"),
  );
});

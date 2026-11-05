import type { IncomingMessage, ServerResponse } from "node:http";
import {
  advance,
  createGame,
  publicView,
  saoPauloDate,
  type Game,
} from "./game.js";

export interface SessionStore {
  // load/save são síncronos: leitura, checagem de versão e gravação não se intercalam no SQLite.
  load(
    req: IncomingMessage,
    res: ServerResponse,
    today: string,
  ): { game: Game; save(game: Game): void };
}
export function json(res: ServerResponse, status: number, value: unknown) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    Vary: "Cookie",
  });
  res.end(JSON.stringify(value));
}
class InvalidBody extends Error {}
async function body(req: IncomingMessage): Promise<Record<string, unknown>> {
  // A Vercel já pode ter lido o stream e preenchido req.body.
  let value: unknown = (req as IncomingMessage & { body?: unknown }).body;
  if (value === undefined) {
    const chunks: Buffer[] = [];
    let bytes = 0;
    for await (const chunk of req) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      bytes += buffer.length;
      if (bytes > 4096) throw new InvalidBody();
      chunks.push(buffer);
    }
    value = Buffer.concat(chunks).toString("utf8");
  }
  if (Buffer.isBuffer(value)) value = value.toString("utf8");
  if (typeof value === "string") {
    if (Buffer.byteLength(value) > 4096) throw new InvalidBody();
    try {
      value = JSON.parse(value);
    } catch {
      throw new InvalidBody();
    }
  }
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Buffer.byteLength(JSON.stringify(value)) > 4096
  )
    throw new InvalidBody();
  return value as Record<string, unknown>;
}
export function createApiHandler(
  store: SessionStore,
  now: () => Date = () => new Date(),
) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    try {
      const path = new URL(req.url ?? "/", "http://local").pathname;
      if (!["/api/game", "/api/action", "/api/today"].includes(path)) {
        json(res, 404, { error: "Rota inexistente." });
        return;
      }
      if (
        (path === "/api/game" && req.method !== "GET") ||
        (path !== "/api/game" && req.method !== "POST")
      ) {
        json(res, 405, { error: "Método inválido." });
        return;
      }
      if (req.method === "POST") {
        let origin: URL | undefined;
        try {
          if (req.headers.origin) origin = new URL(req.headers.origin);
        } catch {
          /* Origem malformada é rejeitada abaixo. */
        }
        if (
          !origin ||
          !["http:", "https:"].includes(origin.protocol) ||
          origin.host !== req.headers.host ||
          !req.headers["content-type"]?.startsWith("application/json")
        ) {
          json(res, 403, { error: "Origem da solicitação inválida." });
          return;
        }
      }
      const data = req.method === "POST" ? await body(req) : {};
      const today = saoPauloDate(now());
      const session = store.load(req, res, today);
      let game = session.game;
      if (req.method === "POST") {
        if (data.version !== game.version || data.date !== game.date) {
          json(res, 409, {
            error: "A partida foi atualizada. Confira o estado atual.",
            game: publicView(game, today),
          });
          return;
        }
        if (path === "/api/today") {
          if (game.date !== today) {
            game = createGame(today);
          }
        } else {
          if (
            (data.action !== "guess" && data.action !== "reveal") ||
            (data.action === "guess" &&
              (typeof data.answer !== "string" || data.answer.length > 200))
          ) {
            json(res, 400, {
              error: "Resposta inválida. Use até 200 caracteres.",
            });
            return;
          }
          game = advance(
            game,
            data.action,
            typeof data.answer === "string" ? data.answer : "",
          );
        }
        session.save(game);
      }
      json(res, 200, publicView(game, today));
    } catch (error) {
      if (error instanceof InvalidBody || error instanceof SyntaxError) {
        json(res, 400, { error: "Solicitação inválida." });
        return;
      }
      console.error(
        "Falha interna na API",
        error instanceof Error ? error.message : "Erro",
      );
      json(res, 500, {
        error: "Não foi possível carregar a partida. Tente novamente.",
      });
    }
  };
}

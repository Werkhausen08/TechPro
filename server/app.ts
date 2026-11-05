import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { createHash, randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { dirname, resolve, extname } from "node:path";
import { createGame, type Game } from "./game.js";
import { createApiHandler } from "./http-api.js";

export function createApp(options: {
  dbPath: string;
  production?: boolean;
  now?: () => Date;
}) {
  if (options.dbPath !== ":memory:")
    mkdirSync(dirname(options.dbPath), { recursive: true });
  const db = new DatabaseSync(options.dbPath);
  db.exec(
    "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, game TEXT NOT NULL, touched INTEGER NOT NULL);",
  );
  const api = createApiHandler(
    {
      load(req, res, today) {
        const raw = req.headers.cookie?.match(
          /(?:^|;\s*)ani_session=([a-f0-9]{64})(?:;|$)/,
        )?.[1];
        const hash = (value: string) =>
          createHash("sha256").update(value).digest("hex");
        const row = raw
          ? (db
              .prepare("SELECT game FROM sessions WHERE id = ?")
              .get(hash(raw)) as { game: string } | undefined)
          : undefined;
        const token = raw && row ? raw : randomBytes(32).toString("hex");
        const id = hash(token);
        const game: Game = row ? JSON.parse(row.game) : createGame(today);
        if (!row) {
          res.setHeader(
            "Set-Cookie",
            `ani_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000${process.env.COOKIE_SECURE === "1" ? "; Secure" : ""}`,
          );
          db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(
            id,
            JSON.stringify(game),
            Date.now(),
          );
        }
        return {
          game,
          save(next: Game) {
            db.prepare("UPDATE sessions SET game=?, touched=? WHERE id=?").run(
              JSON.stringify(next),
              Date.now(),
              id,
            );
          },
        };
      },
    },
    options.now,
  );
  const server = createServer(async (req, res) => {
    const path = new URL(req.url ?? "/", "http://local").pathname;
    if (!path.startsWith("/api/")) {
      if (!options.production) {
        if (devMiddleware)
          return devMiddleware(req, res, () => {
            res.writeHead(404);
            res.end();
          });
        res.writeHead(503);
        res.end("Iniciando");
        return;
      }
      // Somente dist é público. Nunca exponha o checkout ou a pasta server.
      const root = resolve("dist");
      let file = resolve(root, "." + path);
      if (!file.startsWith(root + "/") && file !== root) {
        res.writeHead(403);
        res.end();
        return;
      }
      if (!existsSync(file) || !statSync(file).isFile())
        file = resolve(root, "index.html");
      const mime: Record<string, string> = {
        ".html": "text/html; charset=utf-8",
        ".js": "text/javascript",
        ".css": "text/css",
        ".svg": "image/svg+xml",
      };
      try {
        res.writeHead(200, {
          "Content-Type": mime[extname(file)] ?? "application/octet-stream",
          "X-Content-Type-Options": "nosniff",
        });
        res.end(readFileSync(file));
      } catch {
        res.writeHead(503);
        res.end("Execute npm run build primeiro.");
      }
      return;
    }
    await api(req, res);
  });
  let devMiddleware:
    | ((req: IncomingMessage, res: ServerResponse, next: () => void) => void)
    | undefined;
  return {
    server,
    db,
    setMiddleware: (middleware: typeof devMiddleware) => {
      devMiddleware = middleware;
    },
  };
}

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { createGame, type Game } from "./game.js";
import type { SessionStore } from "./http-api.js";

const NAME = "__Host-ani_game";
const AAD = Buffer.from("AniDesafio/session/v1");
const YEAR = 365 * 24 * 60 * 60 * 1000;
// Nunca há nome correto, aliases ou pistas dentro deste payload. Mesmo assim,
// criptografamos o ID do conteúdo para que ele não entregue o nome do anime.
export function createCookieStore(
  secret: string,
  now: () => Date = () => new Date(),
): SessionStore {
  if (!/^[a-fA-F0-9]{64}$/.test(secret))
    throw new Error("Configure SESSION_SECRET com 64 caracteres hexadecimais.");
  const key = Buffer.from(secret, "hex");
  function encode(game: Game) {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(AAD);
    const ciphertext = Buffer.concat([
      cipher.update(
        JSON.stringify({ game, expires: now().getTime() + YEAR }),
        "utf8",
      ),
      cipher.final(),
    ]);
    return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString(
      "base64url",
    );
  }
  function decode(value: string | undefined): Game | undefined {
    if (!value || value.length > 2048 || !/^[A-Za-z0-9_-]+$/.test(value))
      return;
    try {
      const token = Buffer.from(value, "base64url");
      if (token.length < 29) return;
      const decipher = createDecipheriv(
        "aes-256-gcm",
        key,
        token.subarray(0, 12),
      );
      decipher.setAAD(AAD);
      decipher.setAuthTag(token.subarray(12, 28));
      const payload = JSON.parse(
        Buffer.concat([
          decipher.update(token.subarray(28)),
          decipher.final(),
        ]).toString("utf8"),
      );
      const g = payload.game as Game;
      if (
        !Number.isFinite(payload.expires) ||
        payload.expires <= now().getTime() ||
        !g ||
        typeof g.challengeId !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(g.date) ||
        !Number.isInteger(g.number) ||
        !Number.isInteger(g.version) ||
        g.version < 0 ||
        !Number.isInteger(g.revealed) ||
        g.revealed < 1 ||
        g.revealed > 5 ||
        !["playing", "won", "lost"].includes(g.status)
      )
        return;
      return g;
    } catch {
      return;
    }
  }
  return {
    load(req, res, today) {
      const token = req.headers.cookie
        ?.split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(NAME + "="))
        ?.slice(NAME.length + 1);
      const existing = decode(token);
      const game = existing ?? createGame(today);
      const save = (value: Game) =>
        res.setHeader(
          "Set-Cookie",
          `${NAME}=${encode(value)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${YEAR / 1000}`,
        );
      if (!existing) save(game);
      return { game, save };
    },
  };
}

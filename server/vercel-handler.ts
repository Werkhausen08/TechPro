import type { IncomingMessage, ServerResponse } from "node:http";
import { createApiHandler, json } from "./http-api.js";
import { createCookieStore } from "./cookie-session.js";

// Não importa SQLite nem abre portas. A Vercel invoca a função para cada pedido.
// Segredo estável compartilhado por todas as instâncias e pelos três endpoints.
export function createVercelHandler(
  secret: string | undefined,
  now?: () => Date,
) {
  if (!secret || !/^[a-fA-F0-9]{64}$/.test(secret)) {
    return async (_req: IncomingMessage, res: ServerResponse) => {
      json(res, 503, {
        error:
          "A sessão do jogo ainda não foi configurada no servidor. Configure SESSION_SECRET e faça um novo deploy.",
      });
    };
  }
  return createApiHandler(createCookieStore(secret, now), now);
}
export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
) {
  return createVercelHandler(process.env.SESSION_SECRET)(req, res);
}

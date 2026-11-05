import { createApp } from "./app.js";
const production = process.env.NODE_ENV === "production";
const app = createApp({
  dbPath: process.env.DATA_PATH ?? ".data/anidesafio.sqlite",
  production,
});
let closeVite: (() => Promise<void>) | undefined;
if (!production) {
  const { createServer } = await import("vite");
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.setMiddleware(vite.middlewares);
  closeVite = () => vite.close();
}
const port = Number(process.env.PORT ?? 3000);
app.server.listen(port, process.env.HOST ?? "0.0.0.0", () =>
  console.log(
    `AniDesafio iniciado na porta ${port} (${production ? "produção" : "desenvolvimento"})`,
  ),
);
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.on(signal, () => {
    app.server.close(() => {
      app.db.close();
      void closeVite?.().finally(() => process.exit(0));
      if (!closeVite) process.exit(0);
    });
  });

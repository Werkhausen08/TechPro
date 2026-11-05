import { test, expect } from "@playwright/test";
test("página inicial, pistas, recarga, resultado sem spoilers e regras", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Você reconhece/ }),
  ).toBeVisible();
  await page.screenshot({
    path: `test-results/${testInfo.project.name}-home.png`,
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Jogar o desafio diário" }).click();
  await expect(page.getByLabel("Qual é o anime?")).toBeVisible();
  await page.getByRole("button", { name: "Responder", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Digite o nome");
  await expect(page.getByText("1 / 5 pistas")).toBeVisible();
  await page.getByLabel("Qual é o anime?").fill("resposta que não existe");
  await page.getByRole("button", { name: "Responder", exact: true }).click();
  await expect(page.getByText("2 / 5 pistas")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Jogar o desafio diário" }).click();
  await expect(page.getByText("2 / 5 pistas")).toBeVisible();
  for (let n = 3; n <= 5; n++) {
    await page.getByRole("button", { name: /Revelar próxima pista/ }).click();
    await expect(page.getByText(`${n} / 5 pistas`)).toBeVisible();
  }
  await page.screenshot({
    path: `test-results/${testInfo.project.name}-game.png`,
    fullPage: true,
  });
  await page.getByLabel("Qual é o anime?").fill("ainda errado");
  await page.getByRole("button", { name: "Responder", exact: true }).click();
  await expect(page.getByRole("region", { name: "Resultado" })).toBeVisible();
  await expect(
    page.getByText("Partida encerrada", { exact: true }),
  ).toBeVisible();
  const text = await page.evaluate(async () => {
    let value = "";
    Object.defineProperty(navigator, "share", {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          value = text;
        },
      },
      configurable: true,
    });
    (window as unknown as { readShare: () => string }).readShare = () => value;
    return value;
  });
  expect(text).toBe("");
  await page.getByRole("button", { name: "Compartilhar resultado" }).click();
  const shared = await page.evaluate(() =>
    (window as unknown as { readShare: () => string }).readShare(),
  );
  expect(shared).toContain("0/100 pontos");
  expect(shared).toContain("http://127.0.0.1:3100/");
  const answer = await page
    .getByRole("region", { name: "Resultado" })
    .getByRole("heading")
    .textContent();
  expect(shared).not.toContain(answer!);
  await page.getByText("Ver todas as regras e a pontuação").click();
  await expect(page.getByText(/Limpar os dados pode permitir/)).toBeVisible();
  expect(errors).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
test("erro de conexão permite recuperar estado sem reenviar resposta", async ({
  page,
}) => {
  await page.goto("/");
  await page.route("**/api/game", (route) => route.abort());
  await page.getByRole("button", { name: "Jogar o desafio diário" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.unroute("**/api/game");
  await page.getByRole("button", { name: "Tentar novamente" }).click();
  await expect(page.getByLabel("Qual é o anime?")).toBeVisible();
});
test("teclado, movimento reduzido e estados de carregamento", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  // Espere o React montar antes de enviar a primeira tecla ao documento.
  await expect(page.getByRole("heading", { name: /Você reconhece/ })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Ir para o conteúdo" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  let release: () => void = () => {};
  const gate = new Promise<void>((r) => {
    release = r;
  });
  await page.route("**/api/game", async (route) => {
    await gate;
    await route.continue();
  });
  await page.getByRole("button", { name: "Jogar o desafio diário" }).click();
  await expect(page.getByText("Preparando suas pistas…")).toBeVisible();
  release();
  await expect(page.getByLabel("Qual é o anime?")).toBeVisible();
  await page.getByLabel("Qual é o anime?").focus();
  await page.keyboard.type("errado");
  await page.keyboard.press("Enter");
  await expect(page.getByText("2 / 5 pistas")).toBeVisible();
});
test("fontes privadas não são acessíveis pelo servidor Vite nem em produção", async ({
  request,
}) => {
  for (const base of ["http://127.0.0.1:3100", "http://127.0.0.1:3101"]) {
    for (const path of [
      "/server/content.ts",
      "/@fs/workspace/TechPro/server/content.ts",
      "/.data/e2e.sqlite",
    ]) {
      const response = await request.get(base + path);
      const text = await response.text();
      expect(text).not.toContain("export const challenges");
      expect(text).not.toContain("Às vezes, ser reconhecido");
      expect(text).not.toContain("SQLite format");
    }
  }
});

import { test, expect } from "@playwright/test";
import type { GameView } from "../../src/types";

const initialGame: GameView = {
  number: 1,
  date: "2026-11-05",
  today: "2026-11-05",
  version: 0,
  clues: ["Uma pista de exemplo, sem revelar o nome da resposta."],
  status: "playing",
  points: 0,
  possiblePoints: 100,
  attemptsRemaining: 5,
};

test("controles confortáveis para toque e campo sem zoom automático do iOS", async ({
  page,
}, testInfo) => {
  test.skip(
    !testInfo.project.use.hasTouch,
    "Verificação de toque no projeto mobile",
  );
  await page.route("**/api/game", (route) =>
    route.fulfill({ json: initialGame }),
  );
  for (const viewport of [
    { width: 320, height: 690 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const help = page.getByRole("link", { name: /Como jogar/ });
    expect((await help.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.getByRole("button", { name: "Jogar o desafio diário" }).tap();
    const answer = page.getByLabel("Qual é o anime?");
    await expect(answer).toBeVisible();
    expect(
      await answer.evaluate((input) =>
        parseFloat(getComputedStyle(input).fontSize),
      ),
    ).toBeGreaterThanOrEqual(16);
    await expect(answer).toHaveAttribute("enterkeyhint", "send");
    for (const control of [
      page.getByRole("button", { name: "Responder", exact: true }),
      page.getByRole("button", { name: /Revelar próxima pista/ }),
      page.getByRole("button", { name: /Voltar ao início/ }),
    ]) {
      const size = await control.boundingBox();
      expect(size!.height).toBeGreaterThanOrEqual(44);
      expect(size!.width).toBeGreaterThanOrEqual(44);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.getByRole("button", { name: /Voltar ao início/ }).tap();
    await expect(
      page.getByRole("heading", { name: /Você reconhece/ }),
    ).toBeVisible();
  }
});

test("requisição travada deixa de carregar e permite nova tentativa", async ({
  page,
}) => {
  await page.clock.install();
  // O handler mantém a resposta pendente até o AbortController do cliente agir.
  await page.route("**/api/game", () => {});
  await page.goto("/");
  await page.getByRole("button", { name: "Jogar o desafio diário" }).click();
  await expect(page.getByText("Preparando suas pistas…")).toBeVisible();
  await page.clock.fastForward(16000);
  await expect(page.getByRole("alert")).toContainText(
    "Não conseguimos confirmar",
  );
  await expect(
    page.getByRole("button", { name: "Tentar novamente" }),
  ).toBeEnabled();
});

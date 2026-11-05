import { test } from "node:test";
import assert from "node:assert/strict";
import {
  advance,
  contentFor,
  createGame,
  dailyNumber,
  normalize,
  publicView,
  saoPauloDate,
} from "../server/game.js";
import { challenges } from "../server/content.js";
test("pontuação de 100 a 20 e revelação voluntária", () => {
  for (let n = 1; n <= 5; n++) {
    let game = createGame("2026-11-03");
    for (let i = 1; i < n; i++) game = advance(game, "reveal");
    assert.equal(publicView(game, game.date).possiblePoints, 120 - 20 * n);
    game = advance(game, "guess", contentFor(game.number).answer);
    assert.equal(game.status, "won");
    assert.equal(publicView(game, game.date).points, 120 - 20 * n);
    assert.deepEqual(advance(game, "guess", "errada"), game);
    assert.deepEqual(advance(game, "reveal"), game);
  }
});
test("erros avançam e o quinto erro encerra com zero", () => {
  let game = createGame("2026-11-03");
  for (let i = 1; i <= 5; i++) {
    const view = publicView(game, game.date);
    assert.equal(view.attemptsRemaining, 6 - i);
    assert.equal(view.clues.length, i);
    game = advance(game, "guess", "resposta incorreta");
  }
  assert.equal(game.status, "lost");
  assert.equal(publicView(game, game.date).points, 0);
  assert.equal(publicView(game, game.date).attemptsRemaining, 0);
  assert.equal(
    advance(game, "guess", contentFor(game.number).answer).status,
    "lost",
  );
});
test("resposta vazia não avança; quinta pista deixa uma resposta", () => {
  let game = createGame("2026-11-03");
  assert.deepEqual(advance(game, "guess", "   "), game);
  for (let i = 0; i < 4; i++) game = advance(game, "reveal");
  assert.deepEqual(advance(game, "reveal"), game);
  assert.equal(game.status, "playing");
  assert.equal(
    advance(game, "guess", contentFor(game.number).answer).status,
    "won",
  );
});
test("nomes cadastrados aceitam caixa, acentos e espaços, sem aproximação", () => {
  assert.equal(normalize("  NÁRUTO   SHIPPŪDEN "), "naruto shippuden");
  for (let number = 1; number <= 10; number++) {
    const game = {
      ...createGame("2026-11-03"),
      number,
      challengeId: contentFor(number).id,
    };
    const content = contentFor(number);
    for (const answer of [content.answer, ...content.aliases])
      assert.equal(
        advance(
          game,
          "guess",
          "  " + answer.toUpperCase().replaceAll(" ", "   ") + "  ",
        ).status,
        "won",
      );
    assert.equal(
      advance(game, "guess", content.answer + " incorreto").status,
      "playing",
    );
  }
});
test("data do servidor em São Paulo e seleção diária determinística", () => {
  assert.equal(saoPauloDate(new Date("2026-11-04T02:59:59Z")), "2026-11-03");
  assert.equal(saoPauloDate(new Date("2026-11-04T03:00:00Z")), "2026-11-04");
  assert.equal(dailyNumber("2026-01-01"), 1);
  assert.equal(dailyNumber("2026-01-02"), 2);
  assert.equal(
    contentFor(dailyNumber("2026-11-03")).id,
    contentFor(dailyNumber("2026-11-03")).id,
  );
  assert.notEqual(
    contentFor(dailyNumber("2026-11-03")).id,
    contentFor(dailyNumber("2026-11-04")).id,
  );
});
test("API pública contém só pistas abertas e resultado apenas no fim", () => {
  const game = createGame("2026-11-03");
  const view = publicView(game, "2026-11-04");
  assert.equal(view.date, "2026-11-03");
  assert.equal(view.today, "2026-11-04");
  assert.equal(view.clues.length, 1);
  assert.equal("answer" in view, false);
  assert.equal("aliases" in view, false);
  assert.equal("explanation" in view, false);
  const serialized = JSON.stringify(view);
  const content = contentFor(game.number);
  for (const clue of content.clues.slice(1))
    assert.equal(serialized.includes(clue), false);
  const won = publicView(advance(game, "guess", content.answer), game.date);
  assert.equal(won.answer, content.answer);
  assert.equal(won.explanation, content.explanation);
});
test("dez desafios originais completos e identificadores únicos", () => {
  assert.ok(challenges.length >= 10);
  assert.equal(new Set(challenges.map((c) => c.id)).size, challenges.length);
  for (const c of challenges) {
    assert.equal(c.clues.length, 5);
    assert.equal(new Set(c.clues).size, 5);
    assert.ok(c.explanation);
  }
});
test("partida mantém seu conteúdo mesmo se o catálogo for reordenado", () => {
  const game = createGame("2026-11-03");
  const before = publicView(game, game.date);
  challenges.reverse();
  try {
    assert.deepEqual(publicView(game, game.date), before);
    assert.equal(
      advance(
        game,
        "guess",
        challenges.find((c) => c.id === game.challengeId)!.answer,
      ).status,
      "won",
    );
  } finally {
    challenges.reverse();
  }
});

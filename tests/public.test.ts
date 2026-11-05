import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { challenges } from "../server/content.js";
test("build público não contém respostas, aliases nem pistas pré-carregadas", () => {
  assert.ok(
    existsSync("dist/index.html"),
    "Execute npm run build antes de npm test",
  );
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? files(join(dir, entry.name))
        : [join(dir, entry.name)],
    );
  const bundle = files("dist")
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
  for (const challenge of challenges) {
    for (const secret of [
      challenge.answer,
      ...challenge.aliases,
      ...challenge.clues,
      challenge.explanation,
    ])
      assert.ok(
        !bundle.includes(secret),
        `Conteúdo privado no build: ${challenge.id}`,
      );
  }
});

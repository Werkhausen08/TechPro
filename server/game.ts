import { challenges, type Challenge } from "./content.js";
import type { GameView } from "../src/types.js";
export interface Game {
  challengeId: string;
  number: number;
  date: string;
  revealed: number;
  status: GameView["status"];
  version: number;
}
export function saoPauloDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (name: string) => parts.find((p) => p.type === name)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function dailyNumber(date: string): number {
  return (
    Math.floor(
      (Date.parse(`${date}T00:00:00Z`) - Date.parse("2026-01-01T00:00:00Z")) /
        86400000,
    ) + 1
  );
}
export function contentFor(number: number): Challenge {
  return challenges[
    (((number - 1) % challenges.length) + challenges.length) % challenges.length
  ];
}
export function createGame(date: string): Game {
  return {
    challengeId: contentFor(dailyNumber(date)).id,
    number: dailyNumber(date),
    date,
    revealed: 1,
    status: "playing",
    version: 0,
  };
}
export function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}
export function advance(
  game: Game,
  action: "guess" | "reveal",
  answer = "",
): Game {
  if (game.status !== "playing" || (action === "guess" && !answer.trim()))
    return game;
  const next = { ...game, version: game.version + 1 };
  const content = challenges.find((c) => c.id === game.challengeId);
  if (!content) throw new Error("Conteúdo da partida não encontrado");
  if (
    action === "guess" &&
    [content.answer, ...content.aliases].some(
      (a) => normalize(a) === normalize(answer),
    )
  )
    next.status = "won";
  else if (game.revealed < 5) next.revealed++;
  else if (action === "guess") next.status = "lost";
  else return game; // A quinta pista já está aberta: ainda há uma resposta disponível.
  return next;
}
export function publicView(game: Game, today: string): GameView {
  const content = challenges.find((c) => c.id === game.challengeId);
  if (!content) throw new Error("Conteúdo da partida não encontrado");
  return {
    number: game.number,
    date: game.date,
    today,
    version: game.version,
    status: game.status,
    clues: content.clues.slice(0, game.revealed),
    points: game.status === "won" ? 120 - 20 * game.revealed : 0,
    possiblePoints: game.status === "playing" ? 120 - 20 * game.revealed : 0,
    attemptsRemaining: game.status === "playing" ? 6 - game.revealed : 0,
    ...(game.status !== "playing"
      ? { answer: content.answer, explanation: content.explanation }
      : {}),
  };
}

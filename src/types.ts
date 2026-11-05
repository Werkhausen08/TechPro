export interface GameView {
  number: number;
  date: string;
  today: string;
  version: number;
  clues: string[];
  status: "playing" | "won" | "lost";
  points: number;
  possiblePoints: number;
  attemptsRemaining: number;
  answer?: string;
  explanation?: string;
}

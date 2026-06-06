import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { WordChar } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function countCorrect(typed: string, target: string): number {
  let correct = 0;
  for (let i = 0; i < typed.length; i++) {
    if (typed[i] === target[i]) correct++;
  }
  return correct;
}

export function calcWpm(correctChars: number, elapsedMs: number): number {
  const minutes = elapsedMs / 60000;
  return minutes > 0 ? Math.max(0, Math.floor(correctChars / 5 / minutes)) : 0;
}

export function buildDisplayWords(text: string): WordChar[][] {
  if (!text) return [];
  const rawWords = text.split(" ");
  let pos = 0;
  return rawWords.map((word, wi) => {
    const chars: WordChar[] = [];
    for (const ch of word) chars.push({ char: ch, pos: pos++ });
    if (wi < rawWords.length - 1) chars.push({ char: " ", pos: pos++ });
    return chars;
  });
}

// How long the builder took for the board's last built cards, read from its
// own notes on each card: from each "started" to the note that ended that
// stretch (built, stuck, out of sessions), added up until the card was
// first ready for review, without the time it waited for Claude's usage
// limit. Waiting in To do or for the owner's answer does not count: the
// builder was not at work then. Hand-offs compare an idea with these
// (Explorations, through the `work` plug). A card read once is kept: what
// it took does not change.

import type { Card, Cards } from "../../cards/cards.ts";
import type { PastBuild } from "../../plugs/work.ts";
import { readNote, untilOf } from "./builder/protocol.ts";

// The most recent built cards compared with.
const MOST = 30;
// Cards read from the board at once.
const AT_ONCE = 6;

// Notes that end a stretch of building.
const ENDS = new Set([
  "review-ready",
  "blocked",
  "failed",
  "checks-failed",
  "out-of-sessions",
  "by-hand",
  "question",
]);

type Comment = { body: string; at: string };

// Minutes of building on one card, or null when it was never built by the
// builder up to review.
export function buildMinutes(comments: Comment[]): number | null {
  const notes = comments
    .map((one) => ({
      note: readNote(one.body),
      at: Date.parse(one.at),
      body: one.body,
    }))
    .filter((one) => one.note !== null && !Number.isNaN(one.at))
    .sort((a, b) => a.at - b.at);
  let total = 0;
  let from: number | null = null;
  for (const one of notes) {
    if (one.note === "started") {
      from ??= one.at;
    } else if (one.note === "paused" && from !== null) {
      // Waiting for the usage limit: the stretch goes on after it.
      const until = untilOf(one.body)?.getTime() ?? one.at;
      total += one.at - from;
      from = Math.max(until, one.at);
    } else if (ENDS.has(one.note ?? "") && from !== null) {
      total += Math.max(0, one.at - from);
      from = null;
      if (one.note === "review-ready")
        return Math.max(1, Math.round(total / 60_000));
    }
  }
  return null;
}

export class PastBuilds {
  private readonly cards: () => Cards;
  private readonly read = new Map<number, PastBuild | null>();

  constructor(cards: () => Cards) {
    this.cards = cards;
  }

  // The last built cards, newest first; none without a board, or when it
  // cannot be read (an estimate is then made without them).
  async list(): Promise<PastBuild[]> {
    let cards: Cards;
    let all: Card[];
    try {
      cards = this.cards();
      all = await cards.list();
    } catch {
      return [];
    }
    const built = all
      .filter(
        (card) =>
          card.stage === "review" || card.stage === "done" || card.closed,
      )
      .sort((a, b) => b.number - a.number)
      .slice(0, MOST * 2);
    const unread = built.filter((card) => !this.read.has(card.number));
    for (let at = 0; at < unread.length; at += AT_ONCE)
      await Promise.all(
        unread.slice(at, at + AT_ONCE).map((card) => this.readOne(cards, card)),
      );
    return built
      .map((card) => this.read.get(card.number) ?? null)
      .filter((one): one is PastBuild => one !== null)
      .slice(0, MOST);
  }

  private async readOne(cards: Cards, card: Card): Promise<void> {
    try {
      const detail = await cards.show(card.number);
      const minutes = buildMinutes(detail.comments);
      this.read.set(
        card.number,
        minutes === null
          ? null
          : { number: card.number, title: card.title, minutes },
      );
    } catch {
      // Read again next time.
    }
  }
}

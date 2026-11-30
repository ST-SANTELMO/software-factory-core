// Kobble's own releases: whether one newer than the factory this project runs
// is out (the core's release-<version> tags), looked at when the factory
// starts and then once a day. Preparing it puts a card on the board, which
// the builder does like any card (the upgrade-factory skill: the new pin,
// npm install, software-factory upgrade, the checks) and opens as a pull
// request; once that is merged, every computer takes it with its next
// update (project-updates.ts).

import { compareVersions, RELEASE_SOURCE } from "@software-factory/core";

// Where the card that prepares the upgrade is: being put on the board,
// waiting in Backlog (not built until it is in To do), waiting in To do for
// the builder, being built, its pull request ready to merge, or the builder
// stuck on it.
export type UpgradeStep =
  "placing" | "parked" | "waiting" | "building" | "review" | "stuck";

export type ReleaseView = {
  // The newest release, when it is newer than this factory's; else null.
  newest: string | null;
  // The card that prepares it, once there is one (its number not yet known
  // while it is being made).
  card: {
    number: number | null;
    url: string | null;
    step: UpgradeStep;
    // Its pull request, once the builder opened one.
    pullRequest: string | null;
  } | null;
  // Why the card could not be made or moved, the last time it was asked.
  problem: string | null;
};

// The newest version among the core's tags ("refs/tags/release-0.12.0"),
// when it is newer than the one given.
export function newerRelease(tags: string[], current: string): string | null {
  const versions = tags
    .map((tag) => /release-(\d+\.\d+\.\d+)$/.exec(tag.trim())?.[1])
    .filter((version): version is string => version !== undefined)
    .sort(compareVersions);
  const newest = versions.at(-1) ?? null;
  return newest && compareVersions(newest, current) > 0 ? newest : null;
}

// The card's title, the same for everyone, so a second computer finds it
// on the board instead of making another.
export function upgradeTitle(version: string): string {
  return `Upgrade Kobble to ${version}`;
}

export function upgradeBody(from: string, to: string): string {
  return [
    `Kobble ${to} is out; this project's factory is on ${from}.`,
    "",
    "Use the upgrade-factory skill: pin the core at release " +
      `${to} in package.json, run npm install, then \`npx software-factory upgrade\`, ` +
      "and do what it leaves to the owner. Open the pull request with what " +
      "the upgrade did and what changed for the team (the core's commits " +
      `between the two releases: ${compareUrl(from, to)}).`,
    "",
    "Once it is merged, every computer takes it with its next update.",
  ].join("\n");
}

export type ReleaseCard = {
  number: number;
  title: string;
  url: string;
  closed: boolean;
  stage?: string | null;
  pullRequest?: string | null;
  stuck?: boolean;
};

function stepOf(card: ReleaseCard): UpgradeStep {
  if (card.stuck) return "stuck";
  if (card.stage === "review" && card.pullRequest) return "review";
  if (card.stage === "doing") return "building";
  if (card.stage === "todo") return "waiting";
  return "parked";
}

const AHEAD: UpgradeStep[] = [
  "review",
  "building",
  "waiting",
  "stuck",
  "parked",
];

// The open card that prepares the version: the one furthest along when
// there are several (two computers, or presses before the first showed).
function upgradeCard(cards: ReleaseCard[], version: string) {
  return cards
    .filter((one) => !one.closed && one.title === upgradeTitle(version))
    .sort(
      (a, b) =>
        AHEAD.indexOf(stepOf(a)) - AHEAD.indexOf(stepOf(b)) ||
        a.number - b.number,
    )
    .at(0);
}

type ReleasesOptions = {
  current: string;
  // The core's tags, as `git ls-remote --tags` lists them; null when GitHub
  // cannot be reached.
  tags: () => Promise<string[] | null>;
  // The board's cards, as last read.
  cards: () => ReleaseCard[];
  // Puts a card in To do on the connected board, told its number as soon
  // as the issue is made.
  create?: (
    title: string,
    body: string,
    made: (issue: { number: number; url: string }) => void,
  ) => Promise<unknown>;
  // Moves a card to To do.
  build?: (number: number) => Promise<unknown>;
  // Reads the board again, so the card shows where it now is.
  refresh?: () => void;
  onChange: () => void;
};

export class KobbleReleases {
  private newest: string | null = null;
  private offline = false;
  private checkedAt: string | null = null;
  private timer: NodeJS.Timeout | null = null;
  // The card being made or moved to To do, until the board shows it there
  // (or, once that is done, shows it at all).
  private placing: {
    number: number | null;
    url: string | null;
    done: boolean;
  } | null = null;
  private problem: string | null = null;

  private readonly options: ReleasesOptions;

  constructor(options: ReleasesOptions) {
    this.options = options;
  }

  view(): ReleaseView {
    const { newest, problem } = this;
    if (!newest) return { newest: null, card: null, problem: null };
    return { newest, card: this.cardView(newest), problem };
  }

  // The card on the board, or the one being made or moved while the board
  // does not show it in place yet.
  private cardView(newest: string): ReleaseView["card"] {
    const card = upgradeCard(this.options.cards(), newest);
    const { placing } = this;
    const ours = card !== undefined && placing?.number === card.number;
    const placed = !ours || placing.done || stepOf(card) !== "parked";
    if (ours && placed) this.placing = null;
    if (card && placed)
      return {
        number: card.number,
        url: card.url,
        step: stepOf(card),
        pullRequest: card.pullRequest ?? null,
      };
    return (
      placing && {
        number: placing.number,
        url: placing.url,
        step: "placing",
        pullRequest: null,
      }
    );
  }

  // The owner pressed Prepare (or Build it now): a card in To do. It answers
  // at once; the card is made, or moved, in the background, and the view
  // follows it. A card already on its way is left as it is.
  prepare(body: (version: string) => string): void {
    const { newest } = this;
    const { create, build } = this.options;
    if (!newest || this.placing || !create) return;
    const card = upgradeCard(this.options.cards(), newest);
    if (card && stepOf(card) !== "parked") return;
    this.problem = null;
    this.placing = card
      ? { number: card.number, url: card.url, done: false }
      : { number: null, url: null, done: false };
    this.options.onChange();
    const work = card
      ? build?.(card.number)
      : create(upgradeTitle(newest), body(newest), (issue) => {
          this.placing = { ...issue, done: false };
          this.options.onChange();
        });
    void Promise.resolve(work).then(
      () => {
        if (this.placing) this.placing.done = true;
        this.options.refresh?.();
        this.options.onChange();
      },
      (error: unknown) => {
        this.placing = null;
        this.problem = error instanceof Error ? error.message : String(error);
        this.options.onChange();
      },
    );
  }

  // Whether GitHub could not be reached the last time it was asked, and
  // when that was (an ISO time; null before the first look).
  status(): {
    newest: string | null;
    offline: boolean;
    checkedAt: string | null;
  } {
    return {
      newest: this.newest,
      offline: this.offline,
      checkedAt: this.checkedAt,
    };
  }

  async look(): Promise<void> {
    const tags = await this.options.tags();
    const offline = tags === null;
    const newest = tags
      ? newerRelease(tags, this.options.current)
      : this.newest;
    const changed = newest !== this.newest || offline !== this.offline;
    this.newest = newest;
    this.offline = offline;
    this.checkedAt = new Date().toISOString();
    if (changed) this.options.onChange();
  }

  follow(everyMs = 24 * 60 * 60_000): () => void {
    void this.look();
    this.timer = setInterval(() => void this.look(), everyMs);
    this.timer.unref();
    return () => {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
    };
  }
}

// The core's commits between two releases, on GitHub.
function compareUrl(from: string, to: string): string {
  const repository = RELEASE_SOURCE.replace(/^github:/, "");
  return `https://github.com/${repository}/compare/v${from}...v${to}`;
}

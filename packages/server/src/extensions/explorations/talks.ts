// The conversation with the kobold about each exploration: the same talk
// the idea coach holds (coach/talk.ts), with one tool, `board`, that
// changes the exploration's board while it talks (board-tools.ts). What
// was said is kept in the exploration's conversation.md once each turn is
// over, with Claude Code's conversation id to go on with it.

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Claude, KobbleStore } from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";

import { productPicture } from "./product-picture.ts";
import { cardText } from "./card.ts";
import { type CardSources, cardTools } from "./talk-card.ts";

import { EMPTY } from "../../coach/map.ts";
import { Talk } from "../../coach/talk.ts";
import { Refused } from "../../refused.ts";
import { type Act, applyAct } from "./board-acts.ts";
import { boardText, completed } from "./board-things.ts";
import type { BoardTools } from "./board-tools.ts";
import {
  failedNote,
  failedWords,
  type MadeReport,
  reviewWords,
} from "./made.ts";
import { PersonNews, takenIn } from "./person-news.ts";
import { type TalkView, viewOf } from "./talk-view.ts";
import type { ExplorationWorlds } from "./worlds.ts";
import { CHANGE_WORDS } from "./making-words.ts";
import { inLanguage } from "../../language.ts";
import type { Makers } from "./makers.ts";
import { explorationOf, parkIdea, renameExploration } from "./actions.ts";

// It reads the product, and the web for what the product cannot tell it
// (prices, services, rules, how others solve it).
const RIGHTS = {
  readOnly: true,
  tools: ["Read", "Grep", "Glob", "WebSearch", "WebFetch"],
  deny: ["Read(**/.env*)"],
};

type TalksOptions = {
  claude: Claude;
  project: string;
  // The factory's folder: its products, for the kobold's picture of them.
  root?: string;
  store: () => KobbleStore;
  // The made-up worlds the explorations' prototypes share.
  worlds: ExplorationWorlds;
  onChange: () => void;
} & CardSources;

export class ExplorationTalks {
  private readonly talks = new Map<string, Talk>();
  private readonly pointed = new Map<
    string,
    { thing: string; times: number }
  >();
  // What people did on a board since the kobold last heard, by exploration.
  private readonly news = new PersonNews();
  private toolsUrl = "";
  private readonly options: TalksOptions;
  constructor(options: TalksOptions) {
    this.options = options;
  }

  // Where the server answers each exploration's tools (its id is added).
  serveToolsAt(url: string): void {
    this.toolsUrl = url;
    for (const [id, talk] of this.talks) talk.serveToolsAt(`${url}/${id}`);
  }

  view(id: string): TalkView {
    return viewOf(
      this.talks.get(id),
      this.options.store().conversation(id).messages,
      this.pointed.get(id) ?? null,
    );
  }

  // The kobold says a line by itself and points at a thing: a prototype
  // made while it was answering.
  private tell(id: string, text: string, thing: string): void {
    const talk = this.talk(id);
    talk.told(text);
    this.save(id, talk);
    const times = (this.pointed.get(id)?.times ?? 0) + 1;
    this.pointed.set(id, { thing, times });
    this.options.onChange();
  }

  // How the kobold starts making or changing a prototype (the
  // exploration's prototypes, set once both exist).
  private maker: Makers | null = null;

  makeWith(maker: Makers): void {
    this.maker = maker;
  }

  private makers(): Makers {
    if (!this.maker) throw new Refused("Prototypes cannot be made here.");
    return this.maker;
  }

  // A prototype the maker finished: the kobold looks at what it made (the
  // maker's own words and the files it changed), reviews it against the
  // plan, says so, and points at it. Busy answering, it hears of it with
  // the next message instead.
  review(id: string, key: string, made: MadeReport): void {
    const talk = this.talk(id);
    if (talk.working) {
      this.news.add(
        id,
        `got prototype ${key} made (the maker says: ${made.said.slice(0, 600)})`,
      );
      this.tell(
        id,
        `Prototype ${key} is ready (${made.name}). Try it on the board.`,
        made.thing,
      );
      return;
    }
    const times = (this.pointed.get(id)?.times ?? 0) + 1;
    this.pointed.set(id, { thing: made.thing, times });
    talk.opensWith("prototype_made");
    void this.answer(id, talk, reviewWords(key, made));
  }

  // A prototype could not be made: heard at once, or with the next turn
  // while the kobold is answering.
  failed(id: string, key: string, why: string): void {
    const talk = this.talk(id);
    if (talk.working) {
      this.personDid(id, failedNote(key, why));
      return;
    }
    talk.opensWith("prototype_failed");
    void this.answer(id, talk, failedWords(key, why));
  }

  // `things`: what they put on the board by it, taken in once heard.
  personDid(id: string, words: string, things: string[] = []): void {
    this.news.add(id, words, things);
  }

  // Something a person put on the board that the kobold hears at once, said
  // as their own words; it is taken in once the kobold has answered. While
  // it is still answering, it hears it with the next words.
  sayNow(id: string, words: string, things: string[]): void {
    this.news.hold(id, things);
    void this.say(id, words).catch(() => {
      this.personDid(id, `said: ${words}`);
    });
  }

  // A person's words, with the things they attached from the board; the
  // kobold answers with the board in front of it.
  async say(
    id: string,
    text: string,
    attached: string[] = [],
    spokenIn?: string,
  ): Promise<void> {
    const board = this.options.store().board(id);
    const named = attached.flatMap((thing) => {
      const found = board.things.find((one) => one.id === thing);
      return found ? [`${found.kind} ${found.id}`] : [];
    });
    const more =
      named.length > 0
        ? `\n\n(They attached, from the board: ${named.join(", ")}.)`
        : "";
    const said = this.talk(id).heard(text, more);
    if (said === null) return; // it joined the answer being written
    await this.answer(id, this.talk(id), `${said}${more}`, spokenIn);
  }

  // The kobold's first look, when the exploration starts.
  async begin(id: string): Promise<void> {
    const talk = this.talk(id);
    if (talk.working || talk.messages.length > 0) return;
    // A new idea of the team's: the kobold waits for their first words.
    if (!this.options.store().get("explorations", id)?.problem) return;
    await this.answer(
      id,
      talk,
      "We start this exploration. Read the problem and what we heard, draw the picture of how it would work and the one choice that is open first, with two or three ways, and ask what matters most.",
    );
  }

  tools(id: string): BoardTools {
    const talk = this.talk(id);
    return {
      token: talk.token,
      world: { worlds: this.options.worlds, id },
      act: (act) => this.act(id, act, "kobold").said,
      look: () => this.look(id),
      point: (thing) => {
        const store = this.options.store();
        const exploration = store.get("explorations", id);
        if (!exploration) throw new Refused(`There is no exploration “${id}”.`);
        if (
          !completed(exploration, store.board(id)).things.some(
            (one) => one.id === thing,
          )
        )
          throw new Refused(`There is no thing “${thing}” on the board.`);
        const times = (this.pointed.get(id)?.times ?? 0) + 1;
        this.pointed.set(id, { thing, times });
        this.options.onChange();
        return `Pointing at ${thing}.`;
      },
      make: (choice, options, opens, start) => {
        this.makers().make(id, choice, options, opens, start);
        const which =
          options.length > 0
            ? `options ${options.join(", ")}`
            : "all its options";
        return `Making the prototype of ${choice}, ${which} as variants the team switches between; it is on the board now.\n\n${this.look(id)}`;
      },
      change: (prototype, change) => {
        return CHANGE_WORDS[this.makers().change(id, prototype, change)](
          prototype,
        );
      },
      handOff: (split) => this.makers().handOff(id, split),
      deeper: (prototype, keep, ways) =>
        this.makers().deeper(id, prototype, keep, ways),
      another: (prototype, way) => {
        const variant = this.makers().another(id, prototype, way);
        return `Adding variant ${variant} to prototype ${prototype}; the team switches between its variants on the board.`;
      },
      rename: (words) => {
        renameExploration(this.options.store(), id, words);
        this.options.onChange();
        return this.look(id);
      },
      addIdea: (idea) => parkIdea(this.options, idea),
      ...cardTools({
        ...this.options,
        id,
        act: (act) => this.act(id, act, "kobold").said,
      }),
    };
  }

  // A change to the board, by the kobold or a person; what it did and the
  // board now.
  act(id: string, act: Act, by: "kobold" | "person"): { said: string } {
    const store = this.options.store();
    const exploration = explorationOf(store, id);
    const done = applyAct(completed(exploration, store.board(id)), act, by);
    if (act.act === "remove") this.maker?.release(id, act.id);
    store.saveBoard(id, done.board);
    this.options.onChange();
    return { said: `${done.said}\n\n${this.look(id)}` };
  }

  private look(id: string): string {
    const store = this.options.store();
    const exploration = explorationOf(store, id);
    return boardText(exploration, store.board(id));
  }

  private async answer(
    id: string,
    talk: Talk,
    said: string,
    spokenIn?: string,
  ): Promise<void> {
    const store = this.options.store();
    const exploration = explorationOf(store, id);
    const heard = exploration.heard.map((one) => `- ${one.text}`);
    const news = this.news.take(id);
    const did = news.words;
    const making = this.maker?.making(id) ?? [];
    const prompt = [
      said,
      ...(did.length > 0
        ? ["", `(Since you last spoke, they ${did.join("; ")}.)`]
        : []),
      ...(making.length > 0
        ? [
            "",
            `(Prototypes being made now, by the maker: ${making.join("; ")}.)`,
          ]
        : []),
      "",
      "(The board now:",
      boardText(exploration, store.board(id)),
      ...(heard.length > 0 ? ["What we heard:", ...heard] : []),
      ")",
      `(${cardText(store.card(id))})`,
      "",
      "(Think it through first, as your guide says: what is really asked, what you checked, the ways and what breaks them, what is missing, where the exploration goes next. Then answer in at most 60 words, in short Markdown: what changed in a line, a short list when there is more than one point, then one question on its own line.)",
    ].join("\n");
    const answered = await talk.answer(prompt, spokenIn, {
      ...RIGHTS,
      instructions: inLanguage(
        [
          readFileSync(join(guidesFolder, "exploration-coach.md"), "utf8"),
          productPicture(this.options.root ?? "", this.options.project),
        ].join("\n\n"),
      ),
    });
    if (answered) {
      if (takenIn(store, id, news.things)) this.options.onChange();
    } else this.news.giveBack(id, news);
  }

  // The conversation about an exploration (its Stop, for one).
  talk(id: string): Talk {
    const known = this.talks.get(id);
    if (known) return known;
    const store = this.options.store();
    if (!store.get("explorations", id))
      throw new Refused(`There is no exploration “${id}”.`);
    const kept = store.conversation(id);
    const talk: Talk = new Talk({
      claude: this.options.claude,
      cwd: this.options.project,
      who: "The explorer",
      onChange: () => {
        this.options.onChange();
        if (!talk.working) this.save(id, talk);
      },
      kept: {
        conversation: kept.session ?? randomUUID(),
        started: kept.session !== null,
        messages: kept.messages.map((m) => ({
          from: m.from === "kobold" ? "coach" : "owner",
          text: m.text,
        })),
        map: EMPTY,
      },
    });
    talk.serveToolsAt(`${this.toolsUrl}/${id}`);
    talk.keepSteps();
    this.talks.set(id, talk);
    return talk;
  }

  private save(id: string, talk: Talk): void {
    this.options.store().saveConversation(id, {
      session: talk.messages.some((m) => m.from === "coach") ? talk.id : null,
      messages: talk.messages.map((m) => ({
        from: m.from === "coach" ? "kobold" : "you",
        text: m.text,
      })),
    });
  }
}

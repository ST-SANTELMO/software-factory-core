// The panel beside the board: who the kobold is, and two tabs: the chat
// (talk-panel.tsx), shown first, and the plan card (card-panel.tsx) with
// how far each part of the plan is.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { cn } from "@/lib/utils";

import { AreaMarks } from "./area-marks";
import { areasOfCard, CardTab } from "./card-panel";
import { Who } from "./explorer-header";
import { ChatTab } from "./talk-panel";

export function TalkPanel({
  page,
  attached,
  onSent,
  onDetach,
}: Readonly<{
  page: ExplorationPage;
  attached: string[];
  onSent: () => void;
  onDetach: (thing: string) => void;
}>) {
  const { exploration } = page;
  const [refused, setRefused] = useState<string | null>(null);
  // The chat first; the plan card is one click away.
  const [tab, setTab] = useState<Tab>("chat");
  const open = ["waiting", "exploring"].includes(exploration.status);
  return (
    <aside className="flex min-h-0 w-[23rem] flex-none flex-col border-l border-border bg-card max-lg:w-full max-lg:border-t max-lg:border-l-0">
      <Who page={page} />
      <PanelTabs page={page} tab={tab} onTab={setTab} />
      {tab === "card" ? (
        <CardTab page={page} />
      ) : (
        <ChatTab
          page={page}
          refused={refused}
          open={open}
          attached={attached}
          onSent={onSent}
          onDetach={onDetach}
          onRefused={setRefused}
        />
      )}
    </aside>
  );
}

type Tab = "chat" | "card";

// The two tabs: the chat, and the plan card with how far each part is.
function PanelTabs({
  page,
  tab,
  onTab,
}: Readonly<{ page: ExplorationPage; tab: Tab; onTab: (tab: Tab) => void }>) {
  const t = useTranslation().t;
  const one = (which: Tab) =>
    cn(
      "inline-flex h-8 items-center gap-2 border-b-2 px-1 text-[13px] font-medium",
      tab === which
        ? "border-foreground text-foreground"
        : "border-transparent text-muted-foreground hover:text-foreground",
    );
  return (
    <div
      role="tablist"
      className="flex items-center gap-4 border-b border-border px-5"
    >
      <button
        type="button"
        role="tab"
        aria-selected={tab === "chat"}
        className={one("chat")}
        onClick={() => {
          onTab("chat");
        }}
      >
        {t("explore.card.chat")}
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={tab === "card"}
        className={one("card")}
        onClick={() => {
          onTab("card");
        }}
      >
        {t("explore.card.title")}
        <AreaMarks areas={areasOfCard(page.card)} compact />
      </button>
    </div>
  );
}

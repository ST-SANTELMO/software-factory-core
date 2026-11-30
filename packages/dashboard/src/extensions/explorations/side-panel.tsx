// The panel beside the board: who the kobold is, and the chat
// (talk-panel.tsx). The plan opens from the top bar (plan-dialog.tsx).

import { useState } from "react";

import type { ExplorationPage } from "@/api/client";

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
  const [refused, setRefused] = useState<string | null>(null);
  const open = ["waiting", "exploring"].includes(page.exploration.status);
  return (
    <aside className="flex min-h-0 w-[23rem] flex-none flex-col border-l border-border bg-card max-lg:w-full max-lg:border-t max-lg:border-l-0">
      <Who page={page} />
      <ChatTab
        page={page}
        refused={refused}
        open={open}
        attached={attached}
        onSent={onSent}
        onDetach={onDetach}
        onRefused={setRefused}
      />
    </aside>
  );
}

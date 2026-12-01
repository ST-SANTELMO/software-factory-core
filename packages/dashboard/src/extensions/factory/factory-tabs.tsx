// The Factory page's two tabs: the board (/build) and the build line the
// builder follows (/build/flow).

import { Columns3, Workflow } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { PageTabs } from "@/components/layout/page-tabs";

type FactoryTab = "board" | "flow";

// The tab the address opens: Flow for /build/flow, else the board.
const tabOf = (open: string | null): FactoryTab =>
  open === "flow" ? "flow" : "board";

export function FactoryTabs({ tab }: Readonly<{ tab: string | null }>) {
  const t = useTranslation().t;
  return (
    <PageTabs
      label={t("factory.tabs.label")}
      tab={tabOf(tab)}
      tabs={[
        {
          id: "board",
          icon: <Columns3 aria-hidden />,
          name: t("factory.tabs.board"),
          to: "/build",
        },
        {
          id: "flow",
          icon: <Workflow aria-hidden />,
          name: t("factory.tabs.flow"),
          to: "/build/flow",
        },
      ]}
    />
  );
}

// The open tab's content: the flow, or the board (the children).
export function TabShown({
  tab,
  flow,
  children,
}: Readonly<{ tab: string | null; flow: ReactNode; children: ReactNode }>) {
  return tabOf(tab) === "flow" ? flow : children;
}

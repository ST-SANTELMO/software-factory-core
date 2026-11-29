// Testing on the page: its page (#testing, #testing/new, #testing/<test>),
// in the sidebar's Work group after the Factory. The app mounts it only
// while Testing is installed.

import { UserCheck } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useRead } from "@/api/query";
import { testsSchema } from "@/api/schemas/testing";
import { useReport } from "@/lib/meet";
import { testerNow } from "@/lib/meet-view";
import type { PageModule, PageProps } from "@/lib/page-module";

import { TestingPage } from "./testing-page";

function Page({ open }: PageProps) {
  return <TestingPage open={open} />;
}

// Mimic: at work while a test waits or runs.
function Watch() {
  const t = useTranslation().t;
  const { data } = useRead("/api/kobble/testing", testsSchema);
  const on = (data?.tests ?? [])
    .filter((test) => test.status === "queued" || test.status === "running")
    .map((test) => test.persona?.name ?? "")
    .filter(Boolean);
  const now = testerNow(on, t);
  useReport("tester", now ? { now, last: null } : null);
  return null;
}

export const testing: PageModule = {
  id: "testing",
  pages: [
    {
      id: "testing",
      Page,
      sidebar: {
        group: "work",
        icon: <UserCheck aria-hidden />,
        color: "var(--merged)",
      },
      Watch,
    },
  ],
};

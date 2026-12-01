// A picture on the spec: Doodle's Mermaid diagram with its title, drawn in
// the app's look (board/diagram.ts), the same diagram GitHub draws in the
// issue. One that cannot be drawn shows its text.

import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";

import { useDiagram } from "./board/diagram";

type Picture = NonNullable<
  NonNullable<ExplorationPage["card"]>["pictures"]
>[number];

export function SpecPicture({ picture }: Readonly<{ picture: Picture }>) {
  const t = useTranslation().t;
  const { svg, problem } = useDiagram(picture.diagram);
  return (
    <figure className="grid gap-2 rounded-2xl border border-line-soft bg-card p-4">
      <figcaption className="text-[13px] font-semibold">
        {picture.title}
      </figcaption>
      {svg && (
        <div
          role="img"
          aria-label={picture.title}
          className="grid place-items-center overflow-x-auto [&_svg]:h-auto [&_svg]:max-w-full"
          // Mermaid's strict mode cleans the picture (board/diagram.ts).
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      )}
      {!svg && !problem && (
        <div className="h-40 animate-pulse rounded-lg bg-ground" />
      )}
      {problem && (
        <>
          <p className="text-xs text-muted-foreground">
            {t("explore.card.pictureProblem")}
          </p>
          <pre className="rounded-md bg-ground p-2 text-xs whitespace-pre-wrap">
            {picture.diagram}
          </pre>
        </>
      )}
    </figure>
  );
}

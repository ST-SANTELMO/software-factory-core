// A file a person put on the board (a PDF, a text, a spreadsheet, a slide
// deck, a recording, anything that is not a picture the kobold can look at):
// its kind's icon, its name, its kind and size, and a way to open it. A
// recording or a film plays on the card itself.

import type { NodeProps } from "@xyflow/react";
import {
  File,
  FileArchive,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Presentation,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { Frame } from "./frame";
import type { ThingNode } from "./nodes";

type Shape = {
  icon: typeof File;
  // What it is, in a word, when its ending says nothing.
  plays?: "audio" | "video";
};

const ending = (name: string) =>
  /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? "";

// The file's look, from its type and its ending.
export function shapeOfFile(type: string, name: string): Shape {
  const end = ending(name);
  if (type.startsWith("audio/")) return { icon: FileAudio, plays: "audio" };
  if (type.startsWith("video/")) return { icon: FileVideo, plays: "video" };
  if (type.startsWith("image/")) return { icon: FileImage };
  if (["xls", "xlsx", "ods", "csv", "tsv", "numbers"].includes(end))
    return { icon: FileSpreadsheet };
  if (["ppt", "pptx", "odp", "key"].includes(end))
    return { icon: Presentation };
  if (["zip", "gz", "tar", "rar", "7z"].includes(end))
    return { icon: FileArchive };
  if (
    type.startsWith("text/") ||
    ["pdf", "doc", "docx", "odt", "rtf", "md", "txt", "json"].includes(end)
  )
    return { icon: FileText };
  return { icon: File };
}

// A size the way people say it.
export function sizeWords(bytes: number): string {
  if (bytes < 1024) return `${String(bytes)} B`;
  if (bytes < 1024 * 1024) return `${String(Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function FileNode({ data }: NodeProps<ThingNode>) {
  const t = useTranslation().t;
  const { thing, page } = data;
  if (thing.kind !== "file") return null;
  const address = `/api/kobble/explorations/file?id=${encodeURIComponent(page.exploration.id)}&name=${encodeURIComponent(thing.file)}`;
  const shape = shapeOfFile(thing.type, thing.title);
  const Icon = shape.icon;
  const end = ending(thing.title);
  return (
    <Frame data={data}>
      <div className="flex items-center gap-2.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-ground text-muted-foreground">
          <Icon aria-hidden className="size-5" />
        </span>
        <div className="grid min-w-0">
          <span className="truncate font-medium" title={thing.title}>
            {thing.title}
          </span>
          <span className="text-xs text-faint">
            {[end.toUpperCase(), sizeWords(thing.size)]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </div>
      </div>
      {shape.plays === "audio" && (
        <audio controls preload="none" src={address} className="nodrag w-full">
          <track kind="captions" />
        </audio>
      )}
      {shape.plays === "video" && (
        <video
          controls
          preload="metadata"
          src={address}
          className="nodrag max-h-[220px] w-full rounded-lg"
        >
          <track kind="captions" />
        </video>
      )}
      <a
        href={address}
        target="_blank"
        rel="noreferrer"
        className="nodrag justify-self-start text-xs font-medium text-blue hover:underline"
      >
        {t("explore.board.openFile")}
      </a>
    </Frame>
  );
}

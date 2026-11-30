// The toolbar for adding to the board: pen, note, file, link, floating
// centred at the bottom (clear of the zoom buttons bottom-left). The file
// tool opens a picker (pictures and any other file); the link tool asks for
// the address.

import { Panel } from "@xyflow/react";
import { Link2, Paperclip, Pencil, StickyNote } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

import { typedAddress } from "./address";
import type { Tool } from "./tool-layer";

const FLOATING =
  "shadow-[0_0_0_1px_var(--border),0_6px_20px_-8px_rgb(20_24_36/0.25)]";

function LinkForm({ onLink }: Readonly<{ onLink: (address: string) => void }>) {
  const t = useTranslation().t;
  const [bad, setBad] = useState(false);
  return (
    <form
      className={`absolute bottom-full left-0 mb-2 flex w-[320px] max-w-[80vw] flex-wrap items-center gap-1.5 rounded-xl bg-card p-1.5 ${FLOATING}`}
      onSubmit={(event) => {
        event.preventDefault();
        const text = new FormData(event.currentTarget).get("address");
        const address = typedAddress(typeof text === "string" ? text : "");
        if (address) onLink(address);
        else setBad(true);
      }}
    >
      <input
        name="address"
        // The person opened it to type: the cursor goes in.
        ref={(box) => box?.focus()}
        aria-label={t("explore.board.mine.linkLabel")}
        placeholder={t("explore.board.mine.linkPlaceholder")}
        aria-invalid={bad}
        onChange={() => {
          setBad(false);
        }}
        className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-card px-2.5 text-[13px] outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-blue/25 aria-invalid:border-destructive"
      />
      <Button type="submit" size="pill-sm">
        <Link2 aria-hidden />
        {t("explore.board.mine.linkAdd")}
      </Button>
      {bad && (
        <p
          role="alert"
          className="basis-full px-1 text-[11.5px] text-destructive"
        >
          {t("explore.board.mine.linkBad")}
        </p>
      )}
    </form>
  );
}

// The file tool opens the computer's picker; the chosen files (pictures, or
// anything else) go in the middle of the view.
function FileTool({
  onFiles,
  onBefore,
}: Readonly<{ onFiles: (files: File[]) => void; onBefore: () => void }>) {
  const t = useTranslation().t;
  const picker = useRef<HTMLInputElement>(null);
  return (
    <>
      <ToolButton
        title={t("explore.board.mine.fileHint")}
        icon={<Paperclip aria-hidden />}
        label={t("explore.board.mine.file")}
        onClick={() => {
          onBefore();
          picker.current?.click();
        }}
      />
      <input
        ref={picker}
        type="file"
        multiple
        tabIndex={-1}
        aria-label={t("explore.board.mine.file")}
        className="sr-only"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          if (files.length > 0) onFiles(files);
        }}
      />
    </>
  );
}

// One tool's button: pressed while its tool is on.
function ToolButton({
  on,
  title,
  icon,
  label,
  onClick,
}: Readonly<{
  on?: boolean;
  title: string;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}>) {
  return (
    <Button
      type="button"
      size="pill-sm"
      variant={on ? "blue" : "ghost"}
      aria-pressed={on ?? false}
      title={title}
      onClick={onClick}
    >
      {icon}
      {label}
    </Button>
  );
}

export function AddToolbar({
  tool,
  onTool,
  onFiles,
  onLink,
}: Readonly<{
  tool: Tool;
  onTool: (tool: Tool) => void;
  onFiles: (files: File[]) => void;
  onLink: (address: string) => void;
}>) {
  const t = useTranslation().t;
  const [linking, setLinking] = useState(false);
  const toggle = (now: Exclude<Tool, null>) => {
    setLinking(false);
    onTool(tool === now ? null : now);
  };
  return (
    <Panel position="bottom-center">
      <div
        role="toolbar"
        aria-label={t("explore.board.mine.label")}
        className={`relative flex items-center gap-1 rounded-xl bg-card p-1 ${FLOATING}`}
      >
        <ToolButton
          on={tool === "pen"}
          title={t("explore.board.mine.penHint")}
          icon={<Pencil aria-hidden />}
          label={t("explore.board.mine.pen")}
          onClick={() => {
            toggle("pen");
          }}
        />
        <ToolButton
          on={tool === "note"}
          title={t("explore.board.mine.noteHint")}
          icon={<StickyNote aria-hidden />}
          label={t("explore.board.mine.note")}
          onClick={() => {
            toggle("note");
          }}
        />
        <FileTool
          onFiles={onFiles}
          onBefore={() => {
            setLinking(false);
            onTool(null);
          }}
        />
        <ToolButton
          on={linking}
          title={t("explore.board.mine.linkHint")}
          icon={<Link2 aria-hidden />}
          label={t("explore.board.mine.link")}
          onClick={() => {
            onTool(null);
            setLinking((now) => !now);
          }}
        />
        {tool && (
          <span className="px-2 text-[11.5px] whitespace-nowrap text-muted-foreground">
            {t(
              tool === "pen"
                ? "explore.board.mine.penOn"
                : "explore.board.mine.noteHere",
            )}
          </span>
        )}
        {linking && (
          <LinkForm
            onLink={(address) => {
              setLinking(false);
              onLink(address);
            }}
          />
        )}
      </div>
    </Panel>
  );
}

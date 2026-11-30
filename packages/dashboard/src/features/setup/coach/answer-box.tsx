import { ArrowUp, Mic } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

import type { CoachView } from "@/api/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { showsVoice } from "@/lib/voice/call";
import { useVoiceCall } from "@/hooks/voice/use-voice-call";
import type { VoiceCall } from "@/lib/voice/voice-call";
import { VoiceView } from "@/components/voice/voice-view";

// Where the owner answers: the box to type in, with Talk beside it (or, as
// a big box, below it with Send); during a call, the voice in its place.
export function Answer({
  call,
  coach,
  onSay,
  placeholder,
  className,
  big = false,
}: Readonly<{
  call: VoiceCall;
  // Whether it is answering, and why it could not.
  coach: Pick<CoachView, "working" | "problem">;
  onSay: (text: string) => Promise<unknown>;
  placeholder?: string;
  className?: string;
  // The first box on a page: a few lines to write in, the buttons below.
  big?: boolean;
}>) {
  const t = useTranslation().t;
  const talking = showsVoice(useVoiceCall(call));
  if (talking)
    return (
      <VoiceView
        call={call}
        coachProblem={coach.problem}
        onEnd={() => {
          call.end();
        }}
      />
    );
  return (
    <Reply
      working={coach.working}
      placeholder={placeholder ?? t("setup.coach.answer")}
      className={className}
      big={big}
      onSay={onSay}
      onTalk={() => {
        call.start();
      }}
    />
  );
}

function Reply({
  working,
  placeholder,
  className,
  big,
  onSay,
  onTalk,
}: Readonly<{
  working: boolean;
  placeholder: string;
  className: string | undefined;
  big: boolean;
  onSay: (text: string) => Promise<unknown>;
  onTalk: () => void;
}>) {
  const t = useTranslation().t;
  const [text, setText] = useState("");
  const id = useId();
  const send = () => {
    if (!text.trim() || working) return;
    void onSay(text.trim());
    setText("");
  };
  return (
    <form
      className={cn(
        big
          ? "grid gap-2 rounded-xl border border-border bg-card p-3 shadow-soft focus-within:border-foreground/30"
          : "flex items-end gap-2 rounded-xl bg-surface p-2 pl-4",
        className,
      )}
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <label htmlFor={id} className="sr-only">
        {t("setup.coach.answerLabel")}
      </label>
      <textarea
        id={id}
        rows={big ? 3 : 2}
        value={text}
        autoFocus
        placeholder={placeholder}
        className={cn(
          "min-h-11 flex-1 resize-none bg-transparent py-2 text-[15px] outline-none placeholder:text-muted-foreground",
          big && "px-1 text-base",
        )}
        onChange={(event) => {
          setText(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.shiftKey) return;
          event.preventDefault();
          send();
        }}
      />
      <Buttons
        big={big}
        canSend={!working && text.trim() !== ""}
        onTalk={onTalk}
      />
    </form>
  );
}

// Talk and Send (at the right, below a big box).
function Buttons({
  big,
  canSend,
  onTalk,
}: Readonly<{ big: boolean; canSend: boolean; onTalk: () => void }>) {
  const t = useTranslation().t;
  return (
    <span className={cn("flex items-center gap-2", big && "justify-end")}>
      <IconAction
        label={t("setup.coach.talk")}
        title={t("setup.coach.talkTitle")}
        onClick={onTalk}
      >
        <Mic aria-hidden />
      </IconAction>
      <Button
        type="submit"
        size="icon"
        aria-label={t("setup.coach.send")}
        className="size-10 rounded-full"
        disabled={!canSend}
      >
        <ArrowUp aria-hidden />
      </Button>
    </span>
  );
}

// A round button with only an icon, beside the box.
function IconAction({
  label,
  title,
  onClick,
  children,
}: Readonly<{
  label: string;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}>) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      aria-label={label}
      title={title}
      className="size-10 rounded-full"
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

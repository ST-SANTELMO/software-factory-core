// How a test came to a bug (core's repro.ts), under its words: the bug's
// moment with the code the persona's browser ran, the requests that failed
// and the errors, and the whole reproduction to copy as JSON (to replay it,
// or hand it to someone).

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import { Button } from "@/components/ui/button";

export function ReproOf({ signal }: Readonly<{ signal: SignalRow }>) {
  const t = useTranslation().t;
  const [copied, setCopied] = useState(false);
  const repro = signal.repro;
  const moment = repro?.moments.at(-1);
  if (!repro || !moment) return null;
  const code = moment.actions.flatMap((action) =>
    action.code ? [action.code] : [],
  );
  return (
    <details className="mt-3 rounded-md border bg-muted/40 px-3 py-2 text-[13px]">
      <summary className="cursor-pointer text-muted-foreground">
        {t("signals.repro.title", { n: repro.moments.length })}
      </summary>
      <div className="mt-2 flex flex-col gap-2">
        {code.length > 0 && (
          <pre className="overflow-x-auto rounded bg-background p-2 font-mono text-[12px]">
            {code.join("\n")}
          </pre>
        )}
        {moment.requests.map((request) => (
          <p
            key={`${request.method} ${request.url} ${String(request.status)}`}
            className="font-mono text-[12px] break-all"
          >
            {request.method} {request.url} → {request.status}: {request.body}
          </p>
        ))}
        {moment.errors.map((error) => (
          <p key={error} className="font-mono text-[12px] break-all">
            {error}
          </p>
        ))}
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => {
            void navigator.clipboard
              .writeText(JSON.stringify(repro, null, 2))
              .then(() => {
                setCopied(true);
              });
          }}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? t("signals.repro.copied") : t("signals.repro.copy")}
        </Button>
      </div>
    </details>
  );
}

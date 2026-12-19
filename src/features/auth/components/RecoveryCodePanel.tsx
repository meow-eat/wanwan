"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Mascot } from "@/components/ui/Mascot";
import { copy } from "@/copy";
import { copyText } from "@/lib/clipboard";

import { saveCodeImage } from "./recovery-actions";

export function RecoveryCodePanel({ code, onContinue }: { code: string; onContinue: () => void }) {
  const [saved, setSaved] = useState(false);
  const [copyState, setCopyState] = useState<string>(copy.recovery.copy);
  const words = code.split(" ");

  return (
    <div className="flex flex-1 flex-col px-6 pt-10 pb-8">
      <div className="flex flex-col items-center text-center">
        <Mascot name="wave" size="intro" />
        <h1 className="text-title mt-2">{copy.recovery.title}</h1>
        <p className="text-text-muted text-body mt-1 max-w-intro">{copy.recovery.body}</p>
      </div>
      <Card className="mt-4 p-3.5">
        <ol className="grid grid-cols-2 gap-2">
          {words.map((word, index) => (
            <li
              key={index}
              className="rounded-chip bg-surface-soft text-row flex gap-2 px-2.5 py-2 font-bold"
            >
              <span aria-hidden className="text-accent w-3.5">
                {index + 1}
              </span>
              <span data-testid="recovery-word">{word}</span>
            </li>
          ))}
        </ol>
        <div className="mt-3 flex gap-2.5">
          <Button
            variant="soft"
            onClick={async () =>
              setCopyState((await copyText(code)) ? copy.recovery.copied : copy.recovery.copyFailed)
            }
          >
            {copyState}
          </Button>
          <Button variant="soft" onClick={() => saveCodeImage(words)}>
            {copy.recovery.saveImage}
          </Button>
        </div>
      </Card>
      <label className="min-h-touch text-body my-2 flex items-center gap-3 font-bold">
        <input
          type="checkbox"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
          className="accent-accent size-5"
        />
        {copy.recovery.saved}
      </label>
      <Button className="mt-auto" disabled={!saved} onClick={onContinue}>
        {copy.recovery.continue}
      </Button>
    </div>
  );
}

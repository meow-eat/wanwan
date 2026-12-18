"use client";

import type { LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";

import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ListRow } from "@/components/ui/ListRow";
import { Sheet } from "@/components/ui/Sheet";
import { errorMessage } from "@/lib/api-client";
import { routes } from "@/routes";

import { useGroupRequest } from "../hooks/use-group-request";

type Props = {
  icon: LucideIcon;
  title: string;
  description?: string;
  sheetTitle: string;
  /** Text and fields between the sheet title and the buttons. */
  children: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  path: string;
  method: "POST" | "DELETE";
  /** False keeps the confirm button off, e.g. until the group name is typed. */
  canConfirm?: boolean;
  /** Called when the sheet closes, so the caller can clear what it holds. */
  onClosed?: () => void;
};

/** A row that opens a confirm sheet; confirming sends the request and leaves the group's page. */
export function GroupDangerAction(props: Props) {
  const { icon, title, description, sheetTitle, children, confirmLabel, cancelLabel } = props;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { run, busy, error, clearError } = useGroupRequest(props.path, props.method, {
    leavesPage: true,
  });
  const message = error ? errorMessage(error) : undefined;
  const close = () => {
    clearError();
    props.onClosed?.();
    setOpen(false);
  };

  return (
    <>
      <ListRow
        danger
        chevron
        icon={icon}
        title={title}
        description={description}
        onClick={() => setOpen(true)}
      />
      <Sheet open={open} onClose={close} title={sheetTitle}>
        <div className="flex flex-col gap-2.5">
          {children}
          {message && <Alert>{message}</Alert>}
          <Button
            variant="dangerSolid"
            disabled={busy || props.canConfirm === false}
            onClick={() => run(() => router.replace(routes.groups))}
          >
            {confirmLabel}
          </Button>
          <Button variant="secondary" onClick={close}>
            {cancelLabel}
          </Button>
        </div>
      </Sheet>
    </>
  );
}

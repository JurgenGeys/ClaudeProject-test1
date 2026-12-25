"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { FlashNotice } from "@/components/flash-notice";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { MoveTaskState } from "@/lib/planning/drag";
import { MOVE_MESSAGES } from "@/lib/planning/labels";
import type { MoveTaskData } from "@/lib/validation/move-task";

/**
 * The message after a move (B8): bottom right, over the full width on a narrow screen. It stays
 * until it is closed or the next action happens.
 */
export function MoveNotice({
  result,
  onClose,
  onUndo,
}: {
  result: NonNullable<MoveTaskState>;
  onClose: () => void;
  onUndo: (undo: MoveTaskData) => void;
}) {
  const router = useRouter();
  const [reloading, startReload] = useTransition();
  const undo = result.ok ? result.undo : null;
  return (
    <div className="fixed inset-x-4 bottom-4 z-50 rounded-lg bg-card shadow-lg sm:left-auto sm:max-w-sm">
      {result.ok ? (
        <FlashNotice className="mb-0">{result.message}</FlashNotice>
      ) : (
        // Text in the normal colour: red text on white is too faint (contrast).
        <Alert role="alert" className="border-destructive">
          <AlertDescription className="text-foreground">{result.message}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-2 p-2">
        {undo ? (
          <Button
            type="button"
            variant="outline"
            className="h-10 px-4"
            onClick={() => onUndo(undo)}
          >
            {MOVE_MESSAGES.undo}
          </Button>
        ) : null}
        {!result.ok && result.taskNumber ? (
          <Button asChild variant="outline" className="h-10 px-4">
            <Link href={`/tasks/${result.taskNumber}`}>{MOVE_MESSAGES.toTask}</Link>
          </Button>
        ) : null}
        {!result.ok && result.reload ? (
          <Button
            type="button"
            variant="outline"
            className="h-10 px-4"
            disabled={reloading}
            // In one transition: the message leaves when the reloaded calendar is there, so a
            // drag cannot start on the old one.
            onClick={() =>
              startReload(() => {
                router.refresh();
                onClose();
              })
            }
          >
            {MOVE_MESSAGES.reload}
          </Button>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          className="ml-auto size-10"
          aria-label={MOVE_MESSAGES.close}
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

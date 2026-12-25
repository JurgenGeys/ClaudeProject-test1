"use client";

import { useRouter } from "next/navigation";
import {
  startTransition,
  useActionState,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";

import { describedBy, FieldError } from "@/components/field-error";
import { FlashNotice } from "@/components/flash-notice";
import { FocusAlert } from "@/components/focus-alert";
import { AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DAY_START_MESSAGES, DEPOT_SETTINGS_MESSAGES } from "@/lib/planning/labels";
import { EARLIEST_DEPOT_START, LATEST_DEPOT_START } from "@/lib/tasks/limits";
import { QUARTER_MINUTES } from "@/lib/time/format";

import { clearDayStartTime, setDayStartTime, type DayStartState } from "./actions";

export type DayStartLineProps = {
  technician: { id: string; fullName: string; startTime: string | null };
  /** `2026-11-23` and `ma 23/11`. */
  day: string;
  dayLabel: string;
  time: string | null;
  deviation: boolean;
  /** The text of the line. */
  text: string;
  /** Place of the line in the column, in pixels. */
  top: number;
};

/**
 * The start line of a column (B8): a button that opens the dialog "Startuur voor één dag". The
 * component stays when there is no time, so the confirmation of "Terug naar standaard" is not
 * lost together with the line.
 */
export function DayStartLine(props: DayStartLineProps) {
  const { technician, day, dayLabel, time, text, top } = props;
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  return (
    <>
      {time === null ? null : (
        <p
          className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-foreground/50"
          style={{ top }}
        >
          <Dialog
            open={open}
            onOpenChange={(next) => {
              setOpen(next);
              setNotice(null);
            }}
          >
            <DialogTrigger asChild>
              <button
                type="button"
                disabled={!hydrated}
                className="pointer-events-auto absolute bottom-0.5 left-1 rounded border border-input bg-card px-1.5 text-left text-[11px] leading-4 font-medium outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {text}{" "}
                <span className="sr-only">
                  , {technician.fullName}, {dayLabel}
                </span>
              </button>
            </DialogTrigger>
            <DialogContent showCloseButton={false} className="sm:max-w-md">
              <DayStartForm
                key={`${day} ${time}`}
                {...props}
                close={() => setOpen(false)}
                saved={(message) => {
                  setOpen(false);
                  setNotice(message);
                }}
              />
            </DialogContent>
          </Dialog>
        </p>
      )}
      {notice ? (
        <div className="fixed right-4 bottom-4 z-50 max-w-sm">
          <FlashNotice>{notice}</FlashNotice>
        </div>
      ) : null}
    </>
  );
}

/** Exists only while the dialog is open, so closing it clears the message and what was typed. */
function DayStartForm({
  technician,
  day,
  dayLabel,
  time,
  deviation,
  close,
  saved,
}: DayStartLineProps & { close: () => void; saved: (message: string) => void }) {
  const router = useRouter();
  const [state, dispatch, pending] = useActionState<DayStartState, FormData>(
    async (previous, data) => {
      const action = data.get("intent") === "clear" ? clearDayStartTime : setDayStartTime;
      const result = await action(previous, data);
      if (result?.ok) {
        saved(result.message);
      }
      return result;
    },
    null,
  );
  const failed = state && !state.ok ? state : null;
  const firstName = technician.fullName.split(" ")[0]!;

  function send(form: HTMLFormElement, intent: "set" | "clear") {
    const data = new FormData(form);
    data.set("intent", intent);
    // A half typed time has the value "": send something invalid, for the right message.
    if (form.querySelector<HTMLInputElement>('input[type="time"]')?.validity.badInput) {
      data.set("startTime", "?");
    }
    startTransition(() => dispatch(data));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(event.currentTarget, "set");
  }

  return (
    <form onSubmit={submit} noValidate autoComplete="off" className="grid gap-4">
      <input type="hidden" name="technicianId" value={technician.id} />
      <input type="hidden" name="day" value={day} />
      <DialogHeader>
        <DialogTitle>{DAY_START_MESSAGES.title(technician.fullName, dayLabel)}</DialogTitle>
        <DialogDescription>
          {technician.startTime === null
            ? DAY_START_MESSAGES.noUsual
            : DAY_START_MESSAGES.usual(firstName, technician.startTime)}
        </DialogDescription>
      </DialogHeader>

      {failed?.formError ? (
        <FocusAlert>
          <AlertDescription>
            <p>{failed.formError}</p>
            {failed.reload ? (
              <Button
                type="button"
                variant="outline"
                className="mt-2 h-10 px-4"
                onClick={() => {
                  close();
                  router.refresh();
                }}
              >
                {DEPOT_SETTINGS_MESSAGES.reload}
              </Button>
            ) : null}
          </AlertDescription>
        </FocusAlert>
      ) : null}

      <div>
        <Label htmlFor="day-start-time" className="block">
          {DAY_START_MESSAGES.field}
        </Label>
        <Input
          id="day-start-time"
          name="startTime"
          type="time"
          step={QUARTER_MINUTES * 60}
          min={EARLIEST_DEPOT_START}
          max={LATEST_DEPOT_START}
          defaultValue={time ?? ""}
          aria-invalid={failed?.fieldError ? true : undefined}
          aria-describedby={describedBy("day-start-hint", failed?.fieldError && "day-start-error")}
          className="mt-1 h-10 w-32"
        />
        <p id="day-start-hint" className="mt-1 text-xs text-muted-foreground">
          {DAY_START_MESSAGES.hint}
        </p>
        <FieldError id="day-start-error" message={failed?.fieldError} />
      </div>

      <DialogFooter className="gap-2">
        <Button type="button" variant="outline" disabled={pending} onClick={close}>
          {DAY_START_MESSAGES.cancel}
        </Button>
        {/* Not a submit button: Enter in the field has to save, not to reset. */}
        {deviation ? (
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={(event) => send(event.currentTarget.form!, "clear")}
          >
            {DAY_START_MESSAGES.reset}
          </Button>
        ) : null}
        <Button type="submit" disabled={pending}>
          {pending ? DAY_START_MESSAGES.saving : DAY_START_MESSAGES.save}
        </Button>
      </DialogFooter>
    </form>
  );
}

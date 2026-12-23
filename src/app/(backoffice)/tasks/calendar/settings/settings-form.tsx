"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";

import { FlashNotice } from "@/components/flash-notice";
import { FocusAlert } from "@/components/focus-alert";
import { AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DEPOT_SETTINGS_MESSAGES } from "@/lib/planning/labels";

import type { SettingsFormState } from "./actions";

/**
 * One block of B9 with its own save button: the summary of a refusal (with the focus), the
 * confirmation after a save and the button. Sent by hand (`onSubmit`) so a refused form keeps
 * what was typed. The fields come from `children`; give them a `key` that follows the saved
 * data, so they show the new values after a save while this form keeps its message.
 */
export function SettingsForm<Errors extends Partial<Record<string, string>>>({
  action,
  submitLabel,
  labelledBy,
  children,
}: {
  action: (
    previous: SettingsFormState<Errors>,
    formData: FormData,
  ) => Promise<SettingsFormState<Errors>>;
  submitLabel: string;
  labelledBy: string;
  children: (errors: Partial<Errors>) => ReactNode;
}) {
  const [state, dispatch, pending] = useActionState<SettingsFormState<Errors>, FormData>(
    action,
    null,
  );
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const alertRef = useRef<HTMLDivElement>(null);

  const failed = state && !state.ok ? state : null;
  const errors: Partial<Errors> = failed?.fieldErrors ?? {};
  const errorCount = Object.keys(errors).length;
  const summary =
    failed?.formError ??
    (errorCount > 0 ? DEPOT_SETTINGS_MESSAGES.notSaved(errorCount) : undefined);

  // After a refused attempt the focus goes to the summary, so a screen reader reads it.
  useEffect(() => {
    if (failed && alertRef.current) {
      alertRef.current.focus();
    }
  }, [failed]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    // A half typed time has the value "", which would mean "not set": send something invalid.
    for (const input of form.querySelectorAll<HTMLInputElement>('input[type="time"]')) {
      if (input.validity.badInput) {
        data.set(input.name, "?");
      }
    }
    startTransition(() => dispatch(data));
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      autoComplete="off"
      aria-labelledby={labelledBy}
      data-hydrated={hydrated ? "true" : undefined}
      className="rounded-lg border border-border bg-card p-5"
    >
      {summary ? (
        <FocusAlert ref={alertRef} className="mb-4">
          <AlertDescription>
            {summary}
            {failed?.reload ? (
              <Button
                type="button"
                variant="outline"
                className="mt-2 block h-10 px-4"
                onClick={() => window.location.reload()}
              >
                {DEPOT_SETTINGS_MESSAGES.reload}
              </Button>
            ) : null}
          </AlertDescription>
        </FocusAlert>
      ) : null}
      {state?.ok ? <FlashNotice>{state.message}</FlashNotice> : null}

      {children(errors)}

      <Button type="submit" disabled={pending || !hydrated} className="mt-5 h-10 px-5">
        {pending ? "Bezig met bewaren…" : submitLabel}
      </Button>
    </form>
  );
}

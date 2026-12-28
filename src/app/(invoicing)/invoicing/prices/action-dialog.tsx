"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from "react";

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
import { PRICE_LIST_MESSAGES } from "@/lib/invoicing/messages";
import type { PriceFieldErrors } from "@/lib/validation/price-list";

import type { PriceActionState } from "./actions";

export type ActionDialogProps = {
  trigger: ReactNode;
  title: string;
  description: string;
  action: (previous: PriceActionState, formData: FormData) => Promise<PriceActionState>;
  submitLabel: string;
  destructive?: boolean;
  /** Called with the confirmation when the server saved; the dialog closes. */
  onDone: (message: string) => void;
  /** The fields, with the messages of a refused attempt. */
  children?: (errors: PriceFieldErrors) => ReactNode;
};

/**
 * A button and its dialog with one Server Action. The form exists only while the dialog is open
 * and is sent by hand (`onSubmit`), so a refusal keeps what was typed (like "Uren corrigeren").
 */
export function ActionDialog({ trigger, ...props }: ActionDialogProps) {
  const [open, setOpen] = useState(false);
  // Set while an answer is on its way: the dialog does not close then.
  const pendingRef = useRef(false);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pendingRef.current) {
          setOpen(next);
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <ActionForm {...props} close={() => setOpen(false)} pendingRef={pendingRef} />
      </DialogContent>
    </Dialog>
  );
}

/** Exported for its test: the lock of the dialog around a Server Action. */
export function ActionForm({
  title,
  description,
  action,
  submitLabel,
  destructive,
  onDone,
  children,
  close,
  pendingRef,
}: Omit<ActionDialogProps, "trigger"> & {
  close: () => void;
  pendingRef: RefObject<boolean>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const [state, dispatch, pending] = useActionState<PriceActionState, FormData>(
    async (previous, formData) => {
      let result: PriceActionState;
      try {
        result = await action(previous, formData);
      } finally {
        // Also when the request itself fails: the dialog must not stay locked.
        pendingRef.current = false;
      }
      if (result?.ok) {
        close();
        onDone(result.message);
      }
      return result;
    },
    null,
  );
  // The answer whose question "Toch bewaren?" was left with "Terug" or by changing a field.
  const [dismissed, setDismissed] = useState<PriceActionState>(null);
  const failure = state && !state.ok ? state : null;
  const errors = failure?.fieldErrors ?? {};
  const confirming = Boolean(failure?.confirmZero) && dismissed !== state;

  // After a refusal the focus goes to the message or the first wrong field.
  useEffect(() => {
    if (!state || state.ok) {
      return;
    }
    if (state.formError) {
      alertRef.current?.focus();
    } else if (state.confirmZero) {
      backRef.current?.focus();
    } else {
      formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    }
  }, [state]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    pendingRef.current = true;
    startTransition(() => dispatch(data));
  }

  function back() {
    if (!confirming) {
      close();
      return;
    }
    setDismissed(state);
    formRef.current?.querySelector<HTMLElement>("input[name=price]")?.focus();
  }

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      onChange={() => setDismissed(state)}
      noValidate
      className="grid grid-cols-[minmax(0,1fr)] gap-4"
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>

      {failure?.formError ? (
        <FocusAlert ref={alertRef}>
          <AlertDescription>
            <p>{failure.formError}</p>
            {failure.reload ? (
              <Button
                type="button"
                variant="outline"
                className="mt-2 h-10 px-4"
                onClick={() => window.location.reload()}
              >
                {PRICE_LIST_MESSAGES.reload}
              </Button>
            ) : null}
          </AlertDescription>
        </FocusAlert>
      ) : null}

      {children?.(errors)}

      {confirming ? (
        <>
          <input type="hidden" name="confirmZero" value="1" />
          <p role="alert" className="rounded-md border border-border bg-muted px-4 py-3 text-sm">
            {PRICE_LIST_MESSAGES.zeroRate}
          </p>
        </>
      ) : null}

      <DialogFooter className="gap-2">
        <Button
          ref={backRef}
          type="button"
          variant="outline"
          disabled={pending}
          className="h-11 md:h-10"
          onClick={back}
        >
          {confirming ? "Terug" : "Annuleren"}
        </Button>
        <Button
          type="submit"
          variant={destructive ? "destructive" : "default"}
          disabled={pending}
          className="h-11 md:h-10"
        >
          {pending ? "Bezig…" : confirming ? "Toch bewaren" : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

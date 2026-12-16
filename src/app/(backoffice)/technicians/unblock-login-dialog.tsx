"use client";

import { useRouter } from "next/navigation";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { LOGIN_MESSAGES } from "@/lib/auth/messages";
import { TECHNICIAN_ACTION_MESSAGES } from "@/lib/technicians/messages";
import { TASK_ACTION_MESSAGES } from "@/lib/tasks/messages";

import { unblockLogin, type TechnicianActionState } from "./actions";

type Props = {
  profileId: string;
  fullName: string;
  email: string;
  /** The end of the block as the page shows it, in Belgian time (`14:35`). */
  blockedUntil: string;
};

/**
 * "Blokkering opheffen" on a row of B7 (technician or office colleague): the button and its
 * confirmation dialog (design B7, ADR-0005). Radix dialog: the focus starts on "Annuleren" and
 * stays inside, Escape closes it and the focus returns to the button. There is no corner cross.
 *
 * The form is sent by hand (`onSubmit` with `startTransition`) like the other dialogs that must
 * stay open after a refusal. A success does not come back here: the action redirects to the
 * page with `?unblocked=<id>`, which shows the confirmation and no longer shows the button. The
 * page gives this component the end of the block in its `key`, so it starts closed when a new
 * block replaced the old one in the meantime.
 */
export function UnblockLoginDialog(props: Props) {
  const [open, setOpen] = useState(false);
  // Set by the form while an answer is on its way: the dialog does not close then.
  const pendingRef = useRef(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!pendingRef.current) {
          setOpen(next);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          className="h-11 px-3 md:h-9"
          // Starts with the visible text (WCAG 2.5.3 Label in Name; the accessibility scan checks it)
          // and tells whose block it is.
          aria-label={`Blokkering opheffen: ${props.fullName}`}
        >
          Blokkering opheffen
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-md"
        // The focus starts on the safe choice, not on the main action.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          cancelRef.current?.focus();
        }}
      >
        <UnblockForm
          {...props}
          close={() => setOpen(false)}
          pendingRef={pendingRef}
          cancelRef={cancelRef}
        />
      </DialogContent>
    </Dialog>
  );
}

function UnblockForm({
  profileId,
  fullName,
  email,
  blockedUntil,
  close,
  pendingRef,
  cancelRef,
}: Props & {
  close: () => void;
  pendingRef: RefObject<boolean>;
  cancelRef: RefObject<HTMLButtonElement | null>;
}) {
  const router = useRouter();
  const alertRef = useRef<HTMLDivElement>(null);
  const [state, dispatch, pending] = useActionState<TechnicianActionState, FormData>(
    unblockLogin,
    null,
  );
  const failed = state && !state.ok ? state : null;
  const firstName = fullName.split(" ")[0];

  useEffect(() => {
    pendingRef.current = pending;
  }, [pending, pendingRef]);

  // After a refusal the focus goes to the message, so a screen reader reads it.
  useEffect(() => {
    if (failed?.formError && alertRef.current) {
      alertRef.current.focus();
    }
  }, [failed]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <input type="hidden" name="profileId" value={profileId} />
      <DialogHeader>
        <DialogTitle>Blokkering van {fullName} opheffen?</DialogTitle>
        <DialogDescription className="text-slate-700">
          Er werd te vaak een verkeerd wachtwoord ingegeven voor {email}. Daarom kan dit account
          zich tot {blockedUntil} niet aanmelden. Hef de blokkering enkel op als je zeker weet dat{" "}
          {firstName} het zelf was, bijvoorbeeld omdat hij je net belde. Was hij het niet, laat de
          blokkering dan staan en verwittig je IT-partner.
        </DialogDescription>
      </DialogHeader>

      {failed ? (
        <Alert
          ref={alertRef}
          tabIndex={-1}
          variant="destructive"
          className="border-red-200 bg-red-50 text-red-900 outline-none focus-visible:ring-2 focus-visible:ring-red-300 *:data-[slot=alert-description]:text-red-900"
        >
          <AlertDescription>
            <p>{failed.formError || LOGIN_MESSAGES.technicalProblem}</p>
            {failed.formError === TECHNICIAN_ACTION_MESSAGES.notActive ? (
              <Button
                type="button"
                variant="outline"
                className="mt-2 h-11 border-red-300 bg-white px-4 text-red-900 md:h-10"
                onClick={() => {
                  close();
                  router.refresh();
                }}
              >
                {TASK_ACTION_MESSAGES.reload}
              </Button>
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      <DialogFooter className="gap-2">
        <Button
          ref={cancelRef}
          type="button"
          variant="outline"
          disabled={pending}
          className="h-11 px-4 md:h-10"
          onClick={close}
        >
          Annuleren
        </Button>
        <Button type="submit" disabled={pending} className="h-11 px-4 md:h-10">
          {pending ? "Bezig met opheffen…" : "Blokkering opheffen"}
        </Button>
      </DialogFooter>
    </form>
  );
}

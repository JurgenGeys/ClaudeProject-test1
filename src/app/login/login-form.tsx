"use client";

import Link from "next/link";
import { use, useActionState, useEffect, useRef } from "react";

import { LoginReadyContext } from "@/components/offline/login-ready";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FORGOT_PASSWORD_PATH } from "@/lib/auth/routes";
import { fieldSummary } from "@/lib/validation/field-summary";

import { login } from "./actions";

// 44 px high, as the design asks for touch targets on a phone.
const inputClass = "mt-1 h-11";

/**
 * The login form (design G1). `notice` is a message that was decided before the form was
 * shown, for example "account uitgeschakeld" after a deactivated user was signed out.
 */
export function LoginForm({ notice }: { notice?: string }) {
  const [state, formAction, pending] = useActionState(login, null);
  const alertRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  const fieldErrors = state?.fieldErrors ?? {};
  const errorCount = Object.keys(fieldErrors).length;
  const message =
    state?.formError ?? (errorCount > 0 ? fieldSummary(errorCount) : (notice ?? undefined));

  // Tells the end-to-end tests that React is attached and the form is ready to be submitted.
  const isReady = use(LoginReadyContext);
  useEffect(() => {
    if (isReady) {
      formRef.current?.setAttribute("data-hydrated", "true");
    }
  }, [isReady]);

  // After a failed attempt the focus goes to the message, so a screen reader reads it
  // and a keyboard user can tab on to the first field.
  useEffect(() => {
    if (state && alertRef.current) {
      alertRef.current.focus();
    }
  }, [state]);

  return (
    <Card className="mt-6 py-0 shadow-sm">
      <CardContent className="p-6">
        {/* `noValidate`: the browser would show its own (English) messages; the server validates. */}
        {/* On submit the focus leaves the message (to the button), so the same message twice in a
            row is announced again when the focus returns to it after the answer. */}
        <form
          ref={formRef}
          action={formAction}
          onSubmit={() => submitRef.current?.focus()}
          noValidate
          className="space-y-4"
        >
          {message ? (
            // Not `role="alert"`: the message gets the focus after every attempt, so a screen reader
            // reads it once from the focus. With the alert role it could be read twice. The same
            // for every message on this screen, so no message stands out (design, ADR-0005).
            <Alert
              ref={alertRef}
              role="status"
              variant="destructive"
              tabIndex={-1}
              className="border-red-200 bg-red-50 text-red-900 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 *:data-[slot=alert-description]:text-red-900"
            >
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          ) : null}

          <div>
            <Label htmlFor="email" className="block">
              E-mailadres
            </Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              defaultValue={state?.email ?? ""}
              aria-invalid={fieldErrors.email ? true : undefined}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
              className={inputClass}
            />
            {fieldErrors.email ? (
              <p id="email-error" className="mt-1 text-sm text-red-700">
                {fieldErrors.email}
              </p>
            ) : null}
          </div>

          <div className="relative">
            <Label htmlFor="password" className="block">
              Wachtwoord
            </Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              aria-invalid={fieldErrors.password ? true : undefined}
              aria-describedby={fieldErrors.password ? "password-error" : undefined}
              className={inputClass}
            />
            {fieldErrors.password ? (
              <p id="password-error" className="mt-1 text-sm text-red-700">
                {fieldErrors.password}
              </p>
            ) : null}
            {/* After the field in the DOM, so the Tab order is e-mail, password, this link, button
                (a link in front of the field would take the focus, and the typed password). It
                is placed top right, level with the label. */}
            <Link
              href={FORGOT_PASSWORD_PATH}
              className="absolute top-0 right-0 text-sm text-muted-foreground underline underline-offset-4"
            >
              Wachtwoord vergeten?
            </Link>
          </div>

          <Button
            ref={submitRef}
            type="submit"
            disabled={pending}
            className="h-11 w-full text-base font-semibold"
          >
            {pending ? "Bezig met aanmelden…" : "Aanmelden"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

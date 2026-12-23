"use client";

import type { FormEvent } from "react";

import { signOut } from "@/app/auth/actions";
import { signOutFromPhone } from "@/lib/offline/sign-out/sign-out";

import { SignOutButtonFace } from "./sign-out-button";

/**
 * "Uitloggen" for a technician: the phone is wiped first, also without a connection (design offline
 * 5.8). The action of the form is only for a tap before React is there; G1 then wipes the phone.
 */
export function PhoneSignOutButton() {
  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void signOutFromPhone();
  }
  return (
    <form action={signOut} onSubmit={handleSubmit}>
      <SignOutButtonFace />
    </form>
  );
}

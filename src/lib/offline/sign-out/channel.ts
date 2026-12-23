/** How the tabs of the app tell each other that somebody signs out (design offline 8.5). */

export const SIGN_OUT_CHANNEL = "signing-out";

export type SignOutMessage =
  /** Show nothing of this account any more. */
  | { type: "hide" }
  /** The data is gone: leave for this address. */
  | { type: "leave"; to: string };

export function announceSignOut(message: SignOutMessage): void {
  if (typeof BroadcastChannel === "undefined") {
    return;
  }
  const channel = new BroadcastChannel(SIGN_OUT_CHANNEL);
  channel.postMessage(message);
  // A message that was posted is still delivered.
  channel.close();
}

/** Returns the function that stops listening. */
export function onSignOutAnnounced(listener: (message: SignOutMessage) => void): () => void {
  if (typeof BroadcastChannel === "undefined") {
    return () => undefined;
  }
  const channel = new BroadcastChannel(SIGN_OUT_CHANNEL);
  channel.onmessage = (event: MessageEvent<SignOutMessage>) => listener(event.data);
  return () => channel.close();
}

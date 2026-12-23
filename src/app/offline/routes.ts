/** The addresses within the offline shell: `/offline#/`, `#/taak/1042` and `#/afgewerkt`. */
export type ShellRoute =
  { screen: "list" } | { screen: "task"; number: number } | { screen: "done" | "unknown" };

export const LIST_HASH = "#/";
export const DONE_HASH = "#/afgewerkt";

export function taskHash(number: number): string {
  return `#/taak/${number}`;
}

export function parseShellRoute(hash: string): ShellRoute {
  if (hash === "" || hash === "#" || hash === LIST_HASH) {
    return { screen: "list" };
  }
  if (hash === DONE_HASH) {
    return { screen: "done" };
  }
  const task = /^#\/taak\/(\d{1,9})$/.exec(hash);
  return task ? { screen: "task", number: Number(task[1]) } : { screen: "unknown" };
}

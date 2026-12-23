import { TodoList, EmptyState } from "@/app/(technician)/my-tasks/my-task-lists";
import { TAB_LIST_CLASSES, tabClasses } from "@/app/(technician)/my-tasks/my-task-tabs";
import type { OfflineSnapshot, SnapshotTask } from "@/lib/offline/schemas";
import type { MyOpenTask } from "@/lib/tasks/my-tasks";
import { myTasksHref } from "@/lib/validation/my-tasks";

import { DONE_HASH, LIST_HASH, taskHash } from "./routes";
import { NotSaved } from "./shell-messages";

/** A saved task as a card of T1 reads it. */
function toOpenTask(task: SnapshotTask): MyOpenTask {
  return {
    ...task,
    id: String(task.number),
    city: task.locationCity,
    pickedUpAt: task.pickedUpAt ? new Date(task.pickedUpAt) : null,
  };
}

function Tabs({ isDone, isConnected }: { isDone: boolean; isConnected: boolean }) {
  return (
    <nav aria-label="Mijn taken" className={TAB_LIST_CLASSES}>
      <a
        href={LIST_HASH}
        aria-current={isDone ? undefined : "page"}
        className={tabClasses(!isDone)}
      >
        Te doen
      </a>
      {isConnected ? (
        <a href={myTasksHref("done")} className={tabClasses(false)}>
          Afgewerkt
        </a>
      ) : (
        // Stays tappable: it then says why, instead of failing without a word (KO-8).
        <a href={DONE_HASH} aria-disabled="true" className={tabClasses(isDone)}>
          <span>
            Afgewerkt <span className="text-xs">(niet zonder verbinding)</span>
          </span>
        </a>
      )}
    </nav>
  );
}

function SavedTasks({
  snapshot,
  today,
  isConnected,
}: {
  snapshot: OfflineSnapshot;
  today: Date;
  isConnected: boolean;
}) {
  if (snapshot.tasks.length === 0) {
    return (
      <EmptyState title="Je hebt vandaag geen taken.">
        {isConnected ? null : "Nieuwe taken zie je als je weer verbinding hebt."}
      </EmptyState>
    );
  }
  return (
    <>
      <TodoList
        tasks={snapshot.tasks.map(toOpenTask)}
        now={today}
        // With a connection the server goes first (US-41 AC-4).
        hrefFor={(task) => (isConnected ? `/my-tasks/${task.number}` : taskHash(task.number))}
        completeHint={isConnected}
      />
      {isConnected ? null : (
        <p className="mt-6 text-sm text-slate-600">
          Taken voor morgen en later zie je als je weer verbinding hebt.
        </p>
      )}
    </>
  );
}

/** T1 out of the saved copy (design offline 5.2). `today` is the day of the last update (A40). */
export function OfflineTaskList({
  snapshot,
  today,
  isDone,
  isConnected,
}: {
  snapshot: OfflineSnapshot;
  today: Date;
  /** The tab "Afgewerkt", which is not saved on the phone. */
  isDone: boolean;
  isConnected: boolean;
}) {
  return (
    <>
      {/* On the tab "Afgewerkt" the focus goes to the message instead. */}
      <h1
        data-route-focus={isDone ? undefined : true}
        tabIndex={-1}
        className="text-2xl font-semibold tracking-tight outline-none"
      >
        Mijn taken
      </h1>
      <Tabs isDone={isDone} isConnected={isConnected} />
      {isDone ? (
        <NotSaved
          title="Niet beschikbaar zonder verbinding"
          explanation="Zonder verbinding zie je enkel je taken van vandaag en je opgepikte taken. Probeer opnieuw als je weer bereik hebt."
          page={myTasksHref("done")}
          isConnected={isConnected}
        />
      ) : (
        <SavedTasks snapshot={snapshot} today={today} isConnected={isConnected} />
      )}
    </>
  );
}

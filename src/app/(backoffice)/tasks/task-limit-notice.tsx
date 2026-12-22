import { Alert, AlertDescription } from "@/components/ui/alert";
import { OVERVIEW_LIMIT_MESSAGES } from "@/lib/tasks/overview-messages";

/**
 * Above a list that holds more tasks than the overview shows (design B1, "Bovengrens"): says that the
 * rest is cut off and what to do about it. Amber like the other notices that ask for attention.
 */
export function TaskLimitNotice({ withPeriod }: { withPeriod: boolean }) {
  return (
    <Alert
      role="status"
      className="mt-4 border-amber-300 bg-amber-50 text-amber-950 *:data-[slot=alert-description]:text-amber-950"
    >
      <AlertDescription>{OVERVIEW_LIMIT_MESSAGES.tooMany(withPeriod)}</AlertDescription>
    </Alert>
  );
}

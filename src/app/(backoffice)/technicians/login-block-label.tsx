import { Badge } from "@/components/ui/badge";
import { formatTime } from "@/lib/time/format";

/**
 * "Aanmelden geblokkeerd tot 14:35" (design B7, ADR-0005): amber label next to the status. The
 * time is Belgian time and comes rounded up to the minute from `getLoginBlocks`, the function the
 * sign-in itself uses. It is written out, so colour is never the only signal.
 */
export function LoginBlockLabel({ until }: { until: Date }) {
  return (
    <Badge className="rounded-full border-transparent bg-amber-100 px-2.5 whitespace-nowrap text-amber-900">
      Aanmelden geblokkeerd tot {formatTime(until)}
    </Badge>
  );
}

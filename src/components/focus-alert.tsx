import { Alert } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

/**
 * The red message in a dialog or form after a refused attempt. The code that shows it moves the
 * focus to it (`ref.current.focus()`), which makes a screen reader read it. It has therefore no
 * `role="alert"`: with both, the message would be read twice. The same approach as the messages
 * on T2 and the sign-in screen. `tabIndex={-1}` makes the message focusable by script, not by Tab.
 */
export function FocusAlert({
  className,
  ...props
}: Omit<React.ComponentProps<typeof Alert>, "variant" | "role" | "tabIndex">) {
  return (
    <Alert
      {...props}
      role={undefined}
      tabIndex={-1}
      variant="destructive"
      className={cn(
        "border-red-200 bg-red-50 text-red-900 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 *:data-[slot=alert-description]:text-red-900",
        className,
      )}
    />
  );
}

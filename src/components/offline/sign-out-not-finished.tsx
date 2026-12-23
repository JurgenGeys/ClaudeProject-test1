import { Button } from "@/components/ui/button";
import { telHref } from "@/lib/phone";

/** "Uitloggen is nog niet helemaal klaar" (design offline 5.9). Never claims a wipe that failed. */
export function SignOutNotFinished({
  isWiped,
  companyPhone,
  onRetry,
}: {
  isWiped: boolean;
  companyPhone?: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="mt-6 rounded-lg border border-slate-300 bg-card p-6">
      <h2 data-route-focus tabIndex={-1} className="text-lg font-semibold outline-none">
        Uitloggen is nog niet helemaal klaar
      </h2>
      <p className="mt-2 text-sm text-slate-700">
        {isWiped
          ? "De gegevens van de vorige aanmelding zijn van deze gsm gewist, maar de app kon het uitloggen niet afronden."
          : "De app kon het uitloggen niet afronden."}{" "}
        Tik op <strong>Opnieuw proberen</strong>. Lukt het niet, sluit de app dan helemaal en open
        ze opnieuw. Lukt het dan nog niet, bel kantoor.
      </p>
      <Button type="button" className="mt-4 h-11 w-full" onClick={onRetry}>
        Opnieuw proberen
      </Button>
      {companyPhone ? (
        <Button asChild variant="outline" className="mt-3 h-11 w-full">
          <a href={telHref(companyPhone)}>Bel kantoor</a>
        </Button>
      ) : null}
    </div>
  );
}

/** A screen of the invoicing that a later build task fills (design facturatie chapter 7). */
export function UpcomingScreen({ title }: { title: string }) {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-muted-foreground">Dit scherm is nog in opbouw.</p>
    </>
  );
}

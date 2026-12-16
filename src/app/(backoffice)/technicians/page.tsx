import type { Metadata } from "next";

import { FlashNotice } from "@/components/flash-notice";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { checkRoleAccess } from "@/lib/auth/role-access";
import { TECHNICIAN_ACTION_MESSAGES } from "@/lib/technicians/messages";
import { listLoginBlocks, listOfficeUsers } from "@/lib/technicians/login-blocks";
import { findActiveProfileName, listTechnicians } from "@/lib/technicians/queries";
import { formatTime } from "@/lib/time/format";
import { cn } from "@/lib/utils";

import { AddTechnicianDialog } from "./add-technician-dialog";
import { DeactivateTechnicianDialog } from "./deactivate-technician-dialog";
import { LoginBlockLabel } from "./login-block-label";
import { ReactivateTechnicianDialog } from "./reactivate-technician-dialog";
import { ResendInviteButton } from "./resend-invite-button";
import { RevokeInvitationDialog } from "./revoke-invitation-dialog";
import { TechnicianNoticeProvider } from "./technician-notice";
import { TechnicianStatusBadge } from "./technician-status-badge";
import { UnblockLoginDialog } from "./unblock-login-dialog";

export const metadata: Metadata = { title: "Techniekers" };

/**
 * B7: the technicians, with "Technieker toevoegen", "Uitnodiging opnieuw versturen" and
 * "Uitnodiging intrekken", "Uitschakelen" and (for switched-off ones) "Opnieuw activeren".
 * Also (ADR-0005, BT-22): who cannot sign in for the moment ("Aanmelden geblokkeerd tot ...", with
 * "Blokkering opheffen"), for active technicians and for the office colleagues in the block
 * "Kantoor". Only the end of a block is shown: no IP addresses, no numbers of attempts.
 */
export default async function TechniciansPage({ searchParams }: PageProps<"/technicians">) {
  // Every page checks the role itself (ADR-0002, rule 3); the layout only handles the display.
  const access = await checkRoleAccess("backoffice");
  if (access.kind !== "allowed") {
    return null; // The layout shows the "not for you" or "unavailable" message.
  }
  const [technicians, officeUsers] = await Promise.all([listTechnicians(), listOfficeUsers()]);
  // Only accounts that can sign in can be blocked in a way that matters: an invited or switched-off
  // account has no label and no button (design B7).
  const blocks = await listLoginBlocks([
    ...technicians.filter((technician) => technician.status === "active"),
    ...officeUsers,
  ]);
  const { unblocked } = await searchParams;
  const unblockedName = await findActiveProfileName(
    typeof unblocked === "string" ? unblocked : undefined,
  );

  return (
    <TechnicianNoticeProvider>
      {unblockedName ? (
        <FlashNotice param="unblocked">
          {TECHNICIAN_ACTION_MESSAGES.loginUnblocked(unblockedName)}
        </FlashNotice>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Techniekers</h1>
        <AddTechnicianDialog />
      </div>

      {technicians.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-border bg-card px-6 py-14 text-center">
          <p className="text-lg font-medium">Er zijn nog geen techniekers.</p>
          <p className="mt-1 text-muted-foreground">
            Voeg je eerste technieker toe. Hij krijgt een mail om een wachtwoord te kiezen.
          </p>
          <div className="mt-4 flex justify-center">
            <AddTechnicianDialog />
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="text-xs tracking-wide text-muted-foreground uppercase">
                <TableHead scope="col">Naam</TableHead>
                <TableHead scope="col">E-mailadres</TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col" className="text-right">
                  Open taken
                </TableHead>
                <TableHead scope="col">
                  <span className="sr-only">Acties</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {technicians.map((technician) => {
                const disabled = technician.status === "disabled";
                return (
                  <TableRow key={technician.id}>
                    <TableCell className={cn("font-medium", disabled && "text-muted-foreground")}>
                      {technician.fullName}
                    </TableCell>
                    <TableCell className={cn(disabled && "text-muted-foreground")}>
                      {technician.email}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        <TechnicianStatusBadge status={technician.status} />
                        {technician.status === "active" && blocks.has(technician.id) ? (
                          <LoginBlockLabel until={blocks.get(technician.id)!} />
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className={cn("text-right", disabled && "text-muted-foreground")}>
                      {technician.openTasks}
                    </TableCell>
                    <TableCell className="text-right">
                      {technician.status === "invited" ? (
                        <div className="flex items-center justify-end gap-2">
                          <ResendInviteButton technicianId={technician.id} />
                          <RevokeInvitationDialog
                            technicianId={technician.id}
                            fullName={technician.fullName}
                          />
                        </div>
                      ) : null}
                      {technician.status === "active" ? (
                        <div className="flex items-center justify-end gap-2">
                          {blocks.has(technician.id) ? (
                            <UnblockLoginDialog
                              key={`${technician.id}-${blocks.get(technician.id)!.toISOString()}`}
                              profileId={technician.id}
                              fullName={technician.fullName}
                              email={technician.email}
                              blockedUntil={formatTime(blocks.get(technician.id)!)}
                            />
                          ) : null}
                          <DeactivateTechnicianDialog
                            technicianId={technician.id}
                            fullName={technician.fullName}
                            openTasks={technician.openTasks}
                          />
                        </div>
                      ) : null}
                      {disabled ? (
                        <div className="flex justify-end">
                          <ReactivateTechnicianDialog
                            technicianId={technician.id}
                            fullName={technician.fullName}
                          />
                        </div>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <section className="mt-10" aria-labelledby="office-heading">
        <h2 id="office-heading" className="text-lg font-semibold">
          Kantoor
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Collega&apos;s van kantoor. Toevoegen of uitschakelen doet je IT-partner.
        </p>
        <div className="mt-3 rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="text-xs tracking-wide text-muted-foreground uppercase">
                <TableHead scope="col">Naam</TableHead>
                <TableHead scope="col">E-mailadres</TableHead>
                <TableHead scope="col">Status</TableHead>
                <TableHead scope="col">
                  <span className="sr-only">Acties</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {officeUsers.map((colleague) => {
                const blockedUntil = blocks.get(colleague.id);
                return (
                  <TableRow key={colleague.id}>
                    {/* May wrap: a table that scrolls sideways on a phone needs a focusable part. */}
                    <TableCell className="font-medium whitespace-normal">
                      {colleague.fullName}
                      {colleague.id === access.user.id ? (
                        <span className="font-normal text-muted-foreground"> (jij)</span>
                      ) : null}
                    </TableCell>
                    <TableCell className="break-words whitespace-normal">
                      {colleague.email}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1.5">
                        <TechnicianStatusBadge status="active" />
                        {blockedUntil ? <LoginBlockLabel until={blockedUntil} /> : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {blockedUntil ? (
                        <div className="flex justify-end">
                          <UnblockLoginDialog
                            key={`${colleague.id}-${blockedUntil.toISOString()}`}
                            profileId={colleague.id}
                            fullName={colleague.fullName}
                            email={colleague.email}
                            blockedUntil={formatTime(blockedUntil)}
                          />
                        </div>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </section>

      <p className="mt-6 text-sm text-muted-foreground">
        Kan iemand zich niet aanmelden en staat er hierboven geen blokkering? Laat hem
        &quot;Wachtwoord vergeten?&quot; gebruiken, of probeer het over een kwartier opnieuw.
      </p>
    </TechnicianNoticeProvider>
  );
}

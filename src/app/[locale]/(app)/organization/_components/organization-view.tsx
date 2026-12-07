"use client";

import { UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "~/components/shell/page-header";
import { Alert } from "~/components/ui/alert";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardBody, CardHeader } from "~/components/ui/card";
import { Dialog, DialogBody, DialogChrome, DialogContent, DialogFooterBar } from "~/components/ui/dialog";
import { Field, Input, NativeSelect } from "~/components/ui/input";
import { mutationCode, unwrapEnvelope } from "~/lib/envelope";
import { api } from "~/trpc/react";
import Loading from "../loading";

const ROLES = ["OWNER", "ADMIN", "OPERATOR", "AUDITOR"] as const;
type Role = (typeof ROLES)[number];

export function OrganizationView() {
  const t = useTranslations("Organization");
  const tt = useTranslations("Trace");
  const tc = useTranslations("Common");
  const utils = api.useUtils();
  const q = api.organization.mine.useQuery();
  const env = unwrapEnvelope(q);
  const [inviting, setInviting] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("OPERATOR");

  const done = (msg: string) => async (res: { result: unknown; error: string | null }) => {
    if (!res.result) return void toast.error(tc(`errors.codes.${mutationCode(res)}`));
    toast.success(msg);
    await utils.organization.mine.invalidate();
  };
  const onError = (e: unknown) => toast.error(tc(`errors.codes.${mutationCode(e)}`));
  const add = api.organization.addMember.useMutation({ onSuccess: async (r) => { await done(t("members.added"))(r); if (r.result) setInviting(false); }, onError });
  const update = api.organization.updateMember.useMutation({ onSuccess: done(t("members.updated")), onError });
  const remove = api.organization.removeMember.useMutation({ onSuccess: done(t("members.removed")), onError });

  if (env.status === "pending") return <Loading />;
  if (env.status === "error") return <div className="p-6"><Alert title={tc(`errors.codes.${env.code}`)} /></div>;
  const org = env.data;
  const canManage = org.viewerRole === "OWNER" || org.viewerRole === "ADMIN";

  return (
    <div className="grid max-w-3xl gap-6 p-4 sm:p-6">
      <PageHeader title={org.name} description={`${tt(`orgKinds.${org.kind}`)}${org.registryKey ? ` · ${org.registryKey}` : ""}`} actions={canManage && <Button variant="primary" onClick={() => setInviting(true)}><UserPlus />{t("members.add")}</Button>} />

      <Card>
        <CardHeader title={t("members.title")} description={t("members.description")} />
        <CardBody className="p-0 pt-3">
          <ul className="divide-y border-t">
            {org.memberships.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="grid size-8 place-items-center rounded-full bg-muted text-xs font-semibold">{m.user.name.slice(0, 1).toUpperCase()}</span>
                <div className="grid min-w-0 flex-1">
                  <span className="truncate text-[13px] font-medium">{m.user.name} {m.isViewer && <Badge className="ml-1">{t("members.you")}</Badge>}</span>
                  <span className="truncate text-xs text-muted-foreground">{m.user.email}</span>
                </div>
                {canManage && !m.isViewer ? (
                  <div className="flex items-center gap-2">
                    <NativeSelect aria-label={t("members.role")} className="h-7 w-auto text-xs" value={m.role} disabled={update.isPending} onChange={(e) => update.mutate({ membershipId: m.id, role: e.target.value as Role })}>
                      {ROLES.map((r) => <option key={r} value={r}>{tt(`roles.${r}`)}</option>)}
                    </NativeSelect>
                    <Button variant="ghost" size="sm" onClick={() => remove.mutate({ id: m.id })} disabled={remove.isPending}>{t("members.remove")}</Button>
                  </div>
                ) : (
                  <Badge tone={m.role === "OWNER" ? "primary" : "neutral"}>{tt(`roles.${m.role}`)}</Badge>
                )}
              </li>
            ))}
          </ul>
        </CardBody>
      </Card>

      <Dialog open={inviting} onOpenChange={setInviting}>
        <DialogContent size="sm">
          <form className="flex min-h-0 flex-col" onSubmit={(e) => { e.preventDefault(); add.mutate({ email, role }); }}>
            <DialogChrome context={org.name} title={t("members.add")} description={t("members.addDescription")} />
            <DialogBody className="grid gap-4">
              <Field label={t("members.email")} htmlFor="m-email">
                <Input id="m-email" type="email" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Field label={t("members.role")} htmlFor="m-role">
                <NativeSelect id="m-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
                  {ROLES.filter((r) => org.viewerRole === "OWNER" || r !== "OWNER").map((r) => <option key={r} value={r}>{tt(`roles.${r}`)}</option>)}
                </NativeSelect>
              </Field>
            </DialogBody>
            <DialogFooterBar>
              <Button type="button" variant="ghost" size="sm" onClick={() => setInviting(false)}>{tc("actions.cancel")}</Button>
              <Button type="submit" variant="primary" size="sm" pending={add.isPending}>{t("members.add")}</Button>
            </DialogFooterBar>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import { KeyRound, Trash2, UserRound } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { Card, SectionTitle } from "@/components/ui/Card";
import { ListRow } from "@/components/ui/ListRow";
import { copy } from "@/copy";
import { requireUser } from "@/features/auth/server/current-user";
import { routes } from "@/routes";

export const metadata = { title: copy.security.title };

export default async function SecurityPage() {
  const user = await requireUser();
  const t = copy.security;
  return (
    <>
      <PageHeader title={t.title} back={routes.settings} />
      <div className="px-page pb-6">
        <Card className="bg-surface-soft p-3.5">
          <b className="text-row block font-extrabold">{t.infoTitle}</b>
          <p className="text-text-muted text-small mt-1">{t.infoBody}</p>
        </Card>
        <SectionTitle>{t.methods}</SectionTitle>
        <Card>
          <ListRow
            icon={UserRound}
            title={t.passwordRow}
            description={user.username}
            value={t.change}
            href={routes.changePassword}
          />
          <ListRow
            icon={KeyRound}
            title={t.codeRow}
            description={t.codeBody}
            value={t.newCode}
            href={routes.newRecoveryCode}
          />
        </Card>
        <Card className="mt-3.5">
          <ListRow icon={Trash2} title={t.deleteAccount} description={t.deleteBody} soon />
        </Card>
      </div>
    </>
  );
}

import { ComingSoon } from "@/components/layout/ComingSoon";
import { requireUser } from "@/features/auth/server/current-user";

export default async function Page() {
  await requireUser();
  return <ComingSoon />;
}

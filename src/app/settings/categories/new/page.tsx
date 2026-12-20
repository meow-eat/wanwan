import { PageHeader } from "@/components/layout/PageHeader";
import { Screen } from "@/components/layout/Screen";
import { copy } from "@/copy";
import { requireUser } from "@/features/auth/server/current-user";
import { CategoryForm } from "@/features/categories/components/CategoryForm";
import { routes } from "@/routes";

export const metadata = { title: copy.categories.newTitle };

export default async function Page() {
  await requireUser();
  return (
    <Screen>
      <PageHeader title={copy.categories.newTitle} back={routes.categories} />
      <CategoryForm />
    </Screen>
  );
}

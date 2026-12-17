import { Screen } from "@/components/layout/Screen";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { copy } from "@/copy";
import { routes } from "@/routes";

export const metadata = { title: copy.offline.title };

export default function OfflinePage() {
  return (
    <Screen>
      <EmptyState mascot="sleeping" title={copy.offline.title} body={copy.offline.body}>
        {/* A plain link forces a real request, which is the point of retrying. */}
        <a href={routes.home} className={buttonClass()}>
          {copy.common.tryAgain}
        </a>
      </EmptyState>
    </Screen>
  );
}

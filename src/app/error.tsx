"use client";

import Link from "next/link";

import { Screen } from "@/components/layout/Screen";
import { Button, buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { copy } from "@/copy";
import { routes } from "@/routes";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Screen>
      <EmptyState mascot="oops" title={copy.error.title} body={copy.error.body}>
        <Button onClick={reset}>{copy.common.tryAgain}</Button>
        <Link href={routes.home} className={buttonClass("secondary")}>
          {copy.common.goToToday}
        </Link>
      </EmptyState>
    </Screen>
  );
}

"use client";

import { useEffect, useState } from "react";

import type { CategoryColor } from "@/domain/enums";
import { getJson } from "@/lib/api-client";
import { apiRoutes } from "@/routes";

export type PickableCategory = { id: string; name: string; color: CategoryColor };

type Loaded = Record<string, PickableCategory[]>;

/**
 * The categories to pick from for where the event goes. The person's own come with the page; a
 * group's are read the first time that group is picked (one request, not one per group).
 */
export function useGroupCategories(own: PickableCategory[], groupId: string | null, seed: Loaded) {
  const [loaded, setLoaded] = useState<Loaded>(seed);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (groupId === null || groupId in loaded) return;
    let current = true;
    getJson<{ categories: PickableCategory[] }>(apiRoutes.categoriesOfGroup(groupId)).then(
      (result) => {
        if (!current) return;
        setFailed(!result.ok);
        if (result.ok) {
          setLoaded((now) => ({ ...now, [groupId]: result.data.categories }));
        }
      },
    );
    return () => {
      current = false;
    };
  }, [groupId, loaded]);

  const isLoading = groupId !== null && !(groupId in loaded) && !failed;
  return { categories: groupId === null ? own : (loaded[groupId] ?? []), isLoading, failed };
}

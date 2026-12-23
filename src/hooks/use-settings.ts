import { useSuspenseQuery } from "@tanstack/react-query";

import { settingsQuery } from "@/lib/data";

export function useSettings() {
  return useSuspenseQuery(settingsQuery).data;
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { usePrefs } from "@/lib/prefs";

import { useAuth } from "./use-auth";

export function useFavorites() {
  const { user } = useAuth();
  const { t } = usePrefs();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const userId = user?.id;

  const query = useQuery({
    queryKey: ["favorites", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("favorites")
        .select("quote_id")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1000);
      if (error) throw new Error(error.message);
      return data.map((r) => r.quote_id);
    },
  });
  const ids = query.data ?? [];

  const mutation = useMutation({
    mutationFn: async (quoteId: string) => {
      if (!userId) throw new Error("Not signed in");
      if (ids.includes(quoteId)) {
        const { error } = await supabase.from("favorites").delete().eq("user_id", userId).eq("quote_id", quoteId);
        if (error) throw new Error(error.message);
        return false;
      }
      const { error } = await supabase.from("favorites").insert({ user_id: userId, quote_id: quoteId });
      if (error) throw new Error(error.message);
      return true;
    },
    onSuccess: (added) => toast.success(added ? t("savedFavorite") : t("removedFavorite")),
    onError: (e) => toast.error(e.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["favorites"] }),
  });

  function toggle(quoteId: string) {
    if (!userId) {
      toast(t("signInToSave"), {
        action: { label: t("signIn"), onClick: () => void navigate({ to: "/auth" }) },
      });
      return;
    }
    mutation.mutate(quoteId);
  }

  return { ids, isFavorite: (id: string) => ids.includes(id), toggle, signedIn: Boolean(userId) };
}

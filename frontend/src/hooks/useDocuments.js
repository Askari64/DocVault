import { useAuth } from "@clerk/react";
import { useQuery } from "@tanstack/react-query";
import { documentService } from "../services/documentService";

export function useDocuments({ mine, limit, cursor }) {
  const { getToken, orgId, userId, isLoaded } = useAuth();
  const queryKey = mine
    ? ["documents", orgId, "mine", userId, limit, cursor]
    : ["documents", orgId, "all", limit, cursor];

  return useQuery({
    queryKey,

    queryFn: async () => {
      const token = await getToken();
      return documentService.getDocuments(token, { mine, limit, cursor });
    },

    // Don't run the query until Clerk has finished loading the user's auth state
    enabled: isLoaded && !!orgId && !!userId,

    // Refresh: How long the data is considered "fresh" before refetching in the background (e.g., 10 minutes)
    staleTime: 1000 * 60 * 10,
  });
}

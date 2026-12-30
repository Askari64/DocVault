import { useAuth } from "@clerk/react";
import { useQuery } from "@tanstack/react-query";
import { documentService } from "../services/documentService";

export function useDocuments({ mine, search, limit, cursor }) {
  const { getToken, orgId, userId, isLoaded } = useAuth();
  const queryKey = mine
    ? ["documents", orgId, "mine", userId, search, limit, cursor]
    : ["documents", orgId, "all", search, limit, cursor];

  return useQuery({
    queryKey,

    queryFn: async ({ signal }) => {
      const token = await getToken();
      return documentService.getDocuments(token, { mine, search, limit, cursor, signal });
    },

    // Don't run the query until Clerk has finished loading the user's auth state
    enabled: isLoaded && !!orgId && !!userId,

    // Refresh: How long the data is considered "fresh" before refetching in the background (e.g., 10 minutes)
    staleTime: 1000 * 60 * 10,
  });
}

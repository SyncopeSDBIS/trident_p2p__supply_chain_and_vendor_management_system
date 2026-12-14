import { useQuery } from "@tanstack/react-query";
import { authService } from "@/services/authService";
import {
  metadataService,
  MetadataDictionaryDTO,
  StatusDefinitionDTO,
} from "@/services/metadataService";

export const METADATA_DICTIONARY_QUERY_KEY = ["metadata", "dictionary"] as const;

/**
 * Fetches and caches the authoritative ERP domain status dictionary
 * from GET /api/v1/metadata/dictionary once per authenticated session.
 */
export function useMetadataDictionary() {
  const query = useQuery<MetadataDictionaryDTO>({
    queryKey: METADATA_DICTIONARY_QUERY_KEY,
    queryFn: () => metadataService.getDictionary(),
    enabled: authService.isAuthenticated(),
    staleTime: 1000 * 60 * 60, // 1 hour
    gcTime: 1000 * 60 * 60 * 24,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const getStatusMeta = (
    status: string | undefined | null
  ): StatusDefinitionDTO | undefined => {
    if (!status) return undefined;
    return query.data?.statuses?.[status];
  };

  return {
    dictionary: query.data,
    statuses: query.data?.statuses,
    getStatusMeta,
    isLoading: query.isLoading,
  };
}

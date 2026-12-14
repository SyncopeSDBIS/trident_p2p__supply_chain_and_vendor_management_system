import { useQueryClient } from "@tanstack/react-query";

/**
 * Custom hook providing centralized cache invalidation across all procurement,
 * quality, and financial queries after any order workflow mutation.
 */
export function useComandaWorkflowMutations(comandaId?: string) {
  const queryClient = useQueryClient();

  const invalidateComandaContext = async (targetId?: string) => {
    const id = targetId || comandaId;
    const promises: Promise<void>[] = [
      queryClient.invalidateQueries({ queryKey: ["comenzi"] }),
      queryClient.invalidateQueries({ queryKey: ["dashboard-livrari"] }),
      queryClient.invalidateQueries({ queryKey: ["ncrs"] }),
      queryClient.invalidateQueries({ queryKey: ["facturi"] }),
    ];

    if (id) {
      promises.push(queryClient.invalidateQueries({ queryKey: ["comandaDetail", id] }));
    }

    await Promise.allSettled(promises);
  };

  return {
    invalidateComandaContext,
    queryClient,
  };
}

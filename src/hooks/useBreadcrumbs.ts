import { useEffect, useMemo, useState } from "react";
import { useLocation, useMatches, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { authService } from "@/services/authService";
import { hasRole } from "@/lib/rbac";
import { ROUTE_GROUP_SIBLINGS } from "@/routes/AppRouter";
import { useBreadcrumbContext } from "@/context/BreadcrumbContext";
import { useTabManager } from "@/hooks/useTabManager";
import { ResolvedBreadcrumbItem, RouteMeta } from "@/models/breadcrumb.models";

export function useBreadcrumbs(): ResolvedBreadcrumbItem[] {
  const matches = useMatches();
  const params = useParams();
  const location = useLocation();
  const queryClient = useQueryClient();
  const currentRole = authService.getCurrentRole();
  const { dynamicMeta, rememberQueryForPath, getPreservedHref } = useBreadcrumbContext();
  const { setPageTitle } = useTabManager();

  const [, setQueryCacheVersion] = useState(0);

  useEffect(() => {
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event?.type === "updated" && event.action?.type === "success") {
        setQueryCacheVersion((v) => v + 1);
      }
    });
    return () => unsubscribe();
  }, [queryClient]);

  // Automatically preserve active query string (filters, pagination) for current pathname
  useEffect(() => {
    rememberQueryForPath(location.pathname, location.search);
  }, [location.pathname, location.search, rememberQueryForPath]);

  const items = useMemo<ResolvedBreadcrumbItem[]>(() => {
    const validMatches = matches.filter((m) => {
      const meta = m.handle as RouteMeta | undefined;
      if (!meta || !meta.title) return false;
      if (!hasRole(currentRole, meta.allowedRoles)) return false;
      return true;
    });

    return validMatches.map((match, index) => {
      const meta = match.handle as RouteMeta;
      const isLast = index === validMatches.length - 1;

      let resolvedName: string | null = null;
      if (isLast && dynamicMeta.label) {
        resolvedName = dynamicMeta.label;
      } else if (typeof meta.title === "function") {
        try {
          resolvedName = meta.title(params, queryClient);
        } catch {
          resolvedName = null;
        }
      } else {
        resolvedName = meta.title;
      }

      const isLoading =
        (isLast && Boolean(dynamicMeta.isLoading)) ||
        (Boolean(meta.isDynamicSegment) && resolvedName === null);

      const groupSiblings = meta.group
        ? (ROUTE_GROUP_SIBLINGS[meta.group] || []).filter((s) =>
            hasRole(currentRole, s.allowedRoles)
          )
        : [];

      const preservedHref = isLast
        ? `${match.pathname}${location.search}`
        : getPreservedHref(match.pathname);

      return {
        id: match.id,
        name: resolvedName || "...",
        isLoading,
        path: match.pathname,
        resolvedHref: preservedHref,
        isVirtualNode: !!meta.isVirtualNode,
        isLast,
        group: meta.group,
        securityScope: meta.securityScope,
        siblings: groupSiblings,
        icon: meta.icon,
      };
    });
  }, [
    matches,
    params,
    queryClient,
    currentRole,
    dynamicMeta.label,
    dynamicMeta.isLoading,
    location.search,
    getPreservedHref,
  ]);

  // Single Source of Truth for document.title via TabContext (zero hardcoded pathname checks)
  useEffect(() => {
    const lastTrail =
      dynamicMeta.dynamicTrail && dynamicMeta.dynamicTrail.length > 0
        ? dynamicMeta.dynamicTrail[dynamicMeta.dynamicTrail.length - 1]
        : null;
    const activeItem = items[items.length - 1];
    const resolvedTitle =
      lastTrail?.label || (activeItem && !activeItem.isLoading ? activeItem.name : null);
    if (resolvedTitle) {
      setPageTitle(resolvedTitle);
    }
  }, [items, dynamicMeta.dynamicTrail, setPageTitle]);

  return items;
}

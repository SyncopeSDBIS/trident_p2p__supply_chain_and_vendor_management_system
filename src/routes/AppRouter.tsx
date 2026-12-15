import React from "react";
import { createBrowserRouter, Navigate, RouteObject } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute } from "./ProtectedRoute";
import { LoginView } from "@/views/auth/LoginView";
import { BreadcrumbSibling, RouteMeta } from "@/models/breadcrumb.models";
import { MODULE_ROLES } from "@/lib/rbac";

const ExecutiveDashboardView = React.lazy(() =>
  import("@/views/dashboard/ExecutiveDashboardView").then((m) => ({
    default: m.ExecutiveDashboardView,
  }))
);
const ComandaListView = React.lazy(() =>
  import("@/views/procurement/ComandaListView").then((m) => ({ default: m.ComandaListView }))
);
const ComandaCreateView = React.lazy(() =>
  import("@/views/procurement/ComandaCreateView").then((m) => ({ default: m.ComandaCreateView }))
);
const ComandaDetailView = React.lazy(() =>
  import("@/views/procurement/ComandaDetailView").then((m) => ({ default: m.ComandaDetailView }))
);
const FacturaListView = React.lazy(() =>
  import("@/views/finance/FacturaListView").then((m) => ({ default: m.FacturaListView }))
);
const ThreeWayMatchWizardView = React.lazy(() =>
  import("@/views/finance/ThreeWayMatchWizardView").then((m) => ({
    default: m.ThreeWayMatchWizardView,
  }))
);
const NirListView = React.lazy(() =>
  import("@/views/finance/NirListView").then((m) => ({ default: m.NirListView }))
);
const OrdinPlataListView = React.lazy(() =>
  import("@/views/finance/OrdinPlataListView").then((m) => ({ default: m.OrdinPlataListView }))
);
const FurnizorListView = React.lazy(() =>
  import("@/views/quality/FurnizorListView").then((m) => ({ default: m.FurnizorListView }))
);
const InspectieListView = React.lazy(() =>
  import("@/views/quality/InspectieListView").then((m) => ({ default: m.InspectieListView }))
);
const NcrListView = React.lazy(() =>
  import("@/views/quality/NcrListView").then((m) => ({ default: m.NcrListView }))
);
const ErpHelpCenterView = React.lazy(() =>
  import("@/views/system/ErpHelpCenterView").then((m) => ({ default: m.ErpHelpCenterView }))
);
const DataRestExplorerView = React.lazy(() =>
  import("@/views/system/DataRestExplorerView").then((m) => ({ default: m.DataRestExplorerView }))
);
const DocumentArchiveView = React.lazy(() =>
  import("@/views/system/DocumentArchiveView").then((m) => ({ default: m.DocumentArchiveView }))
);
const HomeView = React.lazy(() =>
  import("@/views/home/HomeView").then((m) => ({ default: m.HomeView }))
);

/**
 * Single Declarative Route Tree — ZERO hardcoded sibling lists or duplicate route tables.
 * Every group's quick-switcher dropdown and breadcrumb hierarchy is derived automatically from here.
 */
export const APP_ROUTES: RouteObject[] = [
  {
    path: "/login",
    element: <LoginView />,
    handle: {
      title: "Sign In",
      navigable: false,
    } satisfies RouteMeta,
  },
  {
    path: "/",
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          {
            index: true,
            element: <HomeView />,
            handle: {
              title: "Command Center",
              group: "workspace",
              navigable: true,
            } satisfies RouteMeta,
          },
          {
            path: "home",
            element: <Navigate to="/" replace />,
          },
          {
            path: "dashboard",
            element: <ExecutiveDashboardView />,
            handle: {
              title: "Dashboard",
              group: "workspace",
              navigable: true,
            } satisfies RouteMeta,
          },

          // PROCUREMENT MODULE
          {
            path: "procurement",
            element: <ProtectedRoute allowedRoles={MODULE_ROLES.procurement_orders} />,
            handle: {
              title: "Procurement",
              group: "procurement",
              isVirtualNode: true,
              allowedRoles: MODULE_ROLES.procurement_orders,
            } satisfies RouteMeta,
            children: [
              {
                index: true,
                element: <Navigate to="/procurement/orders" replace />,
              },
              {
                path: "orders",
                handle: {
                  title: "Purchase Orders",
                  group: "procurement",
                  navigable: true,
                  allowedRoles: MODULE_ROLES.procurement_orders,
                } satisfies RouteMeta,
                children: [
                  {
                    index: true,
                    element: <ComandaListView />,
                  },
                  {
                    element: <ProtectedRoute allowedRoles={MODULE_ROLES.procurement_create} />,
                    children: [
                      {
                        path: "new",
                        element: <ComandaCreateView />,
                        handle: {
                          title: "New Purchase Order",
                          group: "procurement",
                          navigable: true,
                          allowedRoles: MODULE_ROLES.procurement_create,
                        } satisfies RouteMeta,
                      },
                    ],
                  },
                  {
                    path: ":id",
                    element: <ComandaDetailView />,
                    handle: {
                      isDynamicSegment: true,
                      title: (params, queryClient) => {
                        const id = params.id;
                        if (!id) return null;
                        const detail = queryClient.getQueryData<{
                          numarComanda?: string;
                        }>(["comandaDetail", id]);
                        if (detail?.numarComanda) return detail.numarComanda;
                        const comenzi = queryClient.getQueryData<
                          Array<{ id: string; numarComanda?: string }>
                        >(["comenzi"]);
                        const found = comenzi?.find((c) => c.id === id);
                        if (found?.numarComanda) return found.numarComanda;
                        return null;
                      },
                    } satisfies RouteMeta,
                  },
                ],
              },
            ],
          },

          // FINANCE & TREASURY MODULE
          {
            path: "finance",
            handle: {
              title: "Finance & AP",
              group: "finance",
              isVirtualNode: true,
              allowedRoles: MODULE_ROLES.finance_nir,
              securityScope: "FINANCE",
            } satisfies RouteMeta,
            children: [
              {
                index: true,
                element: <Navigate to="/finance/invoices" replace />,
              },
              {
                element: <ProtectedRoute allowedRoles={MODULE_ROLES.finance_nir} />,
                children: [
                  {
                    path: "nir",
                    element: <NirListView />,
                    handle: {
                      title: "Goods Receipts (NIR)",
                      group: "finance",
                      navigable: true,
                      allowedRoles: MODULE_ROLES.finance_nir,
                    } satisfies RouteMeta,
                  },
                ],
              },
              {
                element: <ProtectedRoute allowedRoles={MODULE_ROLES.finance_invoices} />,
                children: [
                  {
                    path: "invoices",
                    element: <FacturaListView />,
                    handle: {
                      title: "Invoices (AP)",
                      group: "finance",
                      navigable: true,
                      allowedRoles: MODULE_ROLES.finance_invoices,
                      securityScope: "FINANCE",
                    } satisfies RouteMeta,
                  },
                  {
                    path: "reconciliation-3way",
                    element: <ThreeWayMatchWizardView />,
                    handle: {
                      title: "3-Way Match",
                      group: "finance",
                      navigable: true,
                      allowedRoles: MODULE_ROLES.finance_reconciliation,
                      securityScope: "FINANCE",
                    } satisfies RouteMeta,
                  },
                  {
                    path: "payment-orders",
                    element: <OrdinPlataListView />,
                    handle: {
                      title: "Payment Orders",
                      group: "finance",
                      navigable: true,
                      allowedRoles: MODULE_ROLES.finance_payments,
                      securityScope: "FINANCE",
                    } satisfies RouteMeta,
                  },
                ],
              },
            ],
          },

          // QUALITY MODULE
          {
            path: "quality",
            handle: {
              title: "Quality & Vendors",
              group: "quality",
              isVirtualNode: true,
              allowedRoles: ["ROLE_ADMIN", "ROLE_QUALITY", "ROLE_PROCUREMENT", "ROLE_WAREHOUSE"],
            } satisfies RouteMeta,
            children: [
              {
                index: true,
                element: <Navigate to="/quality/suppliers" replace />,
              },
              {
                element: <ProtectedRoute allowedRoles={MODULE_ROLES.quality_suppliers} />,
                children: [
                  {
                    path: "suppliers",
                    element: <FurnizorListView />,
                    handle: {
                      title: "Suppliers (AVL)",
                      group: "quality",
                      navigable: true,
                      allowedRoles: MODULE_ROLES.quality_suppliers,
                    } satisfies RouteMeta,
                  },
                ],
              },
              {
                element: <ProtectedRoute allowedRoles={MODULE_ROLES.quality_inspections} />,
                children: [
                  {
                    path: "inspections",
                    element: <InspectieListView />,
                    handle: {
                      title: "AQL Inspections",
                      group: "quality",
                      navigable: true,
                      allowedRoles: MODULE_ROLES.quality_inspections,
                    } satisfies RouteMeta,
                  },
                ],
              },
              {
                element: <ProtectedRoute allowedRoles={MODULE_ROLES.quality_ncr} />,
                children: [
                  {
                    path: "ncr",
                    element: <NcrListView />,
                    handle: {
                      title: "NCR-8D Reports",
                      group: "quality",
                      navigable: true,
                      allowedRoles: MODULE_ROLES.quality_ncr,
                    } satisfies RouteMeta,
                  },
                ],
              },
            ],
          },

          // SYSTEM & AUDIT MODULE
          {
            path: "system",
            handle: {
              title: "System & Audit",
              group: "system",
              isVirtualNode: true,
              securityScope: "SYSTEM",
            } satisfies RouteMeta,
            children: [
              {
                index: true,
                element: <Navigate to="/system/documents" replace />,
              },
              {
                element: <ProtectedRoute allowedRoles={MODULE_ROLES.system_documents} />,
                children: [
                  {
                    path: "documents",
                    element: <DocumentArchiveView />,
                    handle: {
                      title: "Document Archive",
                      group: "system",
                      navigable: true,
                      allowedRoles: MODULE_ROLES.system_documents,
                    } satisfies RouteMeta,
                  },
                ],
              },
              {
                element: <ProtectedRoute allowedRoles={MODULE_ROLES.system_datarest} />,
                children: [
                  {
                    path: "data-rest",
                    element: <DataRestExplorerView />,
                    handle: {
                      title: "Data REST Explorer",
                      group: "system",
                      navigable: true,
                      allowedRoles: MODULE_ROLES.system_datarest,
                      securityScope: "ADMIN",
                    } satisfies RouteMeta,
                  },
                ],
              },
              {
                path: "help",
                element: <ErpHelpCenterView />,
                handle: {
                  title: "ERP Workflow & Help",
                  group: "system",
                  navigable: true,
                } satisfies RouteMeta,
              },
            ],
          },
        ],
      },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
];

function joinRoutePath(parent: string, segment?: string): string {
  if (!segment) return parent || "/";
  if (segment.startsWith("/")) return segment;
  const base = parent === "/" ? "" : parent.replace(/\/$/, "");
  return `${base}/${segment}`;
}

/**
 * Automatically walks APP_ROUTES once to build a group -> sibling routes map.
 * Zero manual sibling arrays anywhere in the codebase.
 */
function buildGroupSiblingsMap(routes: RouteObject[]): Record<string, BreadcrumbSibling[]> {
  const map: Record<string, BreadcrumbSibling[]> = {};

  const walk = (nodes: RouteObject[], parentPath: string) => {
    for (const node of nodes) {
      const fullPath = node.index ? parentPath : joinRoutePath(parentPath, node.path);
      const meta = node.handle as RouteMeta | undefined;
      if (meta?.navigable && meta.group && typeof meta.title === "string") {
        if (!map[meta.group]) map[meta.group] = [];
        if (!map[meta.group].some((s) => s.path === fullPath)) {
          map[meta.group].push({
            name: meta.title,
            path: fullPath,
            allowedRoles: meta.allowedRoles,
            securityScope: meta.securityScope,
          });
        }
      }
      if (node.children) {
        walk(node.children, fullPath);
      }
    }
  };

  walk(routes, "/");
  return map;
}

export const ROUTE_GROUP_SIBLINGS = buildGroupSiblingsMap(APP_ROUTES);

export const router = createBrowserRouter(APP_ROUTES, {
  basename: import.meta.env.BASE_URL,
});

import React from "react";
import { QueryClient } from "@tanstack/react-query";
import { Params } from "react-router-dom";

export type BreadcrumbBadgeVariant = "success" | "warning" | "danger" | "info" | "neutral";

export interface BreadcrumbStatusBadge {
  label: string;
  variant: BreadcrumbBadgeVariant;
  title?: string;
  category?: string;
  description?: string;
  actionHint?: string;
  immutable?: boolean;
  code?: string;
}

export interface BreadcrumbEntitySibling {
  id: string;
  label: string;
  to: string;
}

export interface BreadcrumbEntitySiblings {
  prev?: BreadcrumbEntitySibling;
  next?: BreadcrumbEntitySibling;
}

export interface BreadcrumbTrailStep {
  id: string;
  label: string;
  onClick?: () => void;
}

export interface DynamicBreadcrumbMeta {
  label?: string;
  isLoading?: boolean;
  statusBadge?: BreadcrumbStatusBadge;
  siblings?: BreadcrumbEntitySiblings;
  dynamicTrail?: BreadcrumbTrailStep[];
  copyValue?: string;
}

export interface PinnedBookmark {
  id: string;
  label: string;
  path: string;
  search?: string;
  badgeLabel?: string;
}

export interface BreadcrumbSibling {
  name: string;
  path: string;
  allowedRoles?: readonly string[];
  securityScope?: string;
}

export type BreadcrumbTitleResolver = (
  params: Params<string>,
  queryClient: QueryClient
) => string | null;

/**
 * Single Declarative Route Metadata attached via React Router `handle`.
 */
export interface RouteMeta {
  title: string | BreadcrumbTitleResolver;
  group?: string;
  isVirtualNode?: boolean;
  isDynamicSegment?: boolean;
  navigable?: boolean;
  allowedRoles?: readonly string[];
  securityScope?: string;
  icon?: React.ReactNode;
}

export type BreadcrumbHandle = RouteMeta;

export interface ResolvedBreadcrumbItem {
  id: string;
  name: string;
  isLoading: boolean;
  path: string;
  resolvedHref: string;
  isVirtualNode: boolean;
  isLast: boolean;
  group?: string;
  securityScope?: string;
  siblings: BreadcrumbSibling[];
  icon?: React.ReactNode;
}

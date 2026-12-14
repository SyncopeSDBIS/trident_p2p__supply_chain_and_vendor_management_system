import { apiClient } from "./apiClient";

export type StatusSeverity =
  | "success"
  | "warning"
  | "destructive"
  | "info"
  | "secondary"
  | "default"
  | "outline";

export interface StatusDefinitionDTO {
  code: string;
  label: string;
  category: string;
  severity: StatusSeverity;
  description: string;
  nextAction: string;
  immutable: boolean;
  allowedTransitions?: string[];
}

export interface PipelineTransitionDTO {
  from: string;
  to: string;
  action: string;
  kind: "happy" | "escape" | "terminal" | string;
}

export interface PipelineDefinitionDTO {
  id: string;
  name: string;
  domain: string;
  route: string;
  filterParam: string;
  summary: string;
  happyPath: string[];
  exceptionStates: string[];
  transitions: PipelineTransitionDTO[];
}

export interface GovernanceRuleDTO {
  id: string;
  title: string;
  category: string;
  value: string;
  description: string;
}

export interface MetadataDictionaryDTO {
  version: string;
  totalStatuses: number;
  statuses: Record<string, StatusDefinitionDTO>;
  pipelines?: PipelineDefinitionDTO[];
  governanceRules?: GovernanceRuleDTO[];
}

export interface WorkflowsTelemetryDTO {
  version: string;
  generatedAt: string;
  pipelines: PipelineDefinitionDTO[];
  governanceRules: GovernanceRuleDTO[];
  liveCounts: Record<string, Record<string, number>>;
}

export const metadataService = {
  async getDictionary(): Promise<MetadataDictionaryDTO> {
    const res = await apiClient.get<MetadataDictionaryDTO>("/v1/metadata/dictionary");
    return res.data;
  },

  async getWorkflowsTelemetry(): Promise<WorkflowsTelemetryDTO> {
    const res = await apiClient.get<WorkflowsTelemetryDTO>("/v1/metadata/workflows");
    return res.data;
  },
};

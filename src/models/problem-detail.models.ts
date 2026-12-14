export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  error?: string;
  incidentId?: string;
  timestamp?: string;
  fieldErrors?: Record<string, string>;
}

export function parseProblemDetail(error: any): ProblemDetail {
  if (error?.response?.data && typeof error.response.data === "object") {
    return error.response.data as ProblemDetail;
  }
  return {
    title: error?.message || "Server communication error",
    detail: "Unable to process the request. Please check your connection and try again.",
    status: error?.response?.status || 500,
  };
}

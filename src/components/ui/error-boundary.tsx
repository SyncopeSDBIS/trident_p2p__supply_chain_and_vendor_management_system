import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "./button";

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an unhandled error:", error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-4 max-w-xl mx-auto my-6">
          <div className="rounded-[4px] border border-rose-500/30 bg-rose-500/5 p-4 text-slate-900 dark:text-zinc-100">
            <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400 mb-2">
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
              <h2 className="text-sm font-semibold tracking-tight">
                {this.props.fallbackTitle || "Module Runtime Exception"}
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-zinc-400 mb-3">
              A rendering exception occurred in this view. Retry the module or reload the workspace.
            </p>
            {this.state.error?.message && (
              <div className="p-2 mb-3 bg-white dark:bg-[#111113] border border-rose-500/20 rounded-[4px] text-[12px] font-mono text-rose-700 dark:text-rose-400 break-all overflow-x-auto">
                {this.state.error.message}
              </div>
            )}
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={this.handleReset}>
                Retry Module
              </Button>
              <Button size="sm" onClick={this.handleReload} className="gap-1.5">
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>Reload Application</span>
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

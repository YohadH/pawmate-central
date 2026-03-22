import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { logger } from "@/lib/logger";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

class AppErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
  };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    logger.error("AppErrorBoundary", "React render error", {
      error,
      componentStack: errorInfo.componentStack,
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4 text-center">
          <div className="max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
            <h1 className="font-display text-2xl font-bold text-foreground">משהו השתבש</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              תיעדנו את התקלה בלוגים של המערכת. אפשר לרענן את העמוד ולנסות שוב.
            </p>
            <Button
              className="mt-6"
              variant="type1"
              onClick={() => window.location.reload()}
            >
              רענון האתר
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default AppErrorBoundary;

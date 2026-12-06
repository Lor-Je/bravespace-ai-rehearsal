import React, { Component, ErrorInfo, ReactNode } from 'react';
import { ShieldAlert, RefreshCw, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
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
    console.error('BraveSpace AI Uncaught Error:', error, errorInfo);
  }

  public handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080D1A] flex items-center justify-center p-4 text-white">
          <div className="max-w-md w-full p-6 sm:p-8 rounded-2xl pro-card-elevated border border-rose-500/60 shadow-glow-rose text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-950 text-rose-400 border border-rose-500 flex items-center justify-center mx-auto shadow-glow-rose">
              <ShieldAlert className="w-8 h-8" />
            </div>
            <h2 className="font-display font-extrabold text-xl text-white">
              Application Render Issue Recovered
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed font-medium">
              BraveSpace AI encountered an unexpected rendering error. Your submitted reports and confidential tokens remain securely saved.
            </p>
            {this.state.error && (
              <div className="p-3 rounded-xl bg-[#080D1A] border border-pro-border text-left font-mono text-[11px] text-rose-300 truncate">
                {this.state.error.message}
              </div>
            )}
            <button
              onClick={this.handleReset}
              className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold text-xs shadow-glow-sky btn-tactile flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              Reload BraveSpace Sanctuary
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

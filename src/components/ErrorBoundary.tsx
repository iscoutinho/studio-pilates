import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'Ocorreu um erro inesperado.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed.error && parsed.operationType) {
        readable = `Falha na operação "${parsed.operationType}" (${parsed.path || 'banco de dados'}): ${parsed.error}`;
      }
    } catch {
      // Keep plain error message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#f4f8f8] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#dce6e5] rounded-2xl p-8">
            <div className="flex items-center gap-3 text-[#082120] mb-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
              <h1 className="text-lg font-bold">Algo deu errado ao carregar o CRM</h1>
            </div>
            <p className="text-sm text-[#45605f] leading-relaxed mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#082120] text-white text-sm font-semibold hover:bg-[#103836] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Recarregar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    const { children } = this.props;
    if (this.state.hasError) {
      let errorDetails = null;
      try {
        errorDetails = JSON.parse(this.state.error?.message || '{}');
      } catch (e) {
        // Not a JSON error
      }

      return (
        <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6 text-center">
          <div className="max-w-xl w-full bg-zinc-900/50 p-10 rounded-3xl border border-red-500/20 space-y-8 shadow-2xl">
            <div className="w-20 h-20 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto">
              <span className="text-red-500 text-4xl">⚠️</span>
            </div>
            <div>
              <h2 className="text-3xl font-black text-white italic uppercase mb-3 text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-red-600">
                Ocorreu um Erro
              </h2>
              <p className="text-zinc-400 leading-relaxed mb-4">
                Algo deu errado ao carregar o sistema. Isso pode ser um problema de permissão ou configuração.
              </p>
              
              {errorDetails ? (
                <div className="bg-black/40 p-4 rounded-xl text-left border border-white/5 space-y-2">
                  <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Detalhes do Erro:</p>
                  <pre className="text-[10px] text-zinc-500 overflow-x-auto whitespace-pre-wrap">
                    {JSON.stringify(errorDetails, null, 2)}
                  </pre>
                </div>
              ) : (
                <p className="text-red-400/50 text-xs italic">{this.state.error?.message}</p>
              )}
            </div>
            <button
              onClick={() => window.location.reload()}
              className="w-full bg-white text-black font-bold py-4 rounded-2xl hover:bg-zinc-200 transition-all shadow-xl"
            >
              Recarregar Página
            </button>
          </div>
        </div>
      );
    }

    return children;
  }
}

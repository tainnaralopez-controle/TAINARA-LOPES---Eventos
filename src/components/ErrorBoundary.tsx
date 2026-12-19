import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F4] text-[#0B2239] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#0B2239]/10 rounded-2xl p-8 text-center">
            <h1 className="font-serif text-3xl font-semibold text-[#0B2239]">
              Algo inesperado aconteceu
            </h1>
            <p className="mt-3 text-sm text-[#3E4E5E] leading-relaxed">
              Não foi possível carregar parte desta página no momento. Atualize a tela ou entre em contato diretamente pelo WhatsApp.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center justify-center px-6 py-2.5 rounded-lg bg-[#0B2239] text-white text-sm font-medium hover:bg-[#13314E] transition-colors cursor-pointer"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

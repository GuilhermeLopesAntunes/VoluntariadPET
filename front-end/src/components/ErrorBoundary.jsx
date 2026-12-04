import { Component } from 'react'
import { AlertTriangle, Home, RotateCcw } from 'lucide-react'

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return {
      hasError: true,
    }
  }

  componentDidCatch(error, info) {
    console.error('Erro capturado pelo ErrorBoundary:', error, info)
  }

  handleRetry = () => {
    this.setState({ hasError: false })
  }

  handleGoHome = () => {
    this.setState({ hasError: false })
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const ong = params.get('ong') || params.get('tenant')
      const target = ong ? `/?ong=${encodeURIComponent(ong)}` : '/'
      window.location.assign(target)
    }
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="mx-auto flow-root min-h-dvh max-w-md">
        <div className="mx-[16px] my-[24px] flex min-h-[70dvh] items-center justify-center">
          <section
            role="alert"
            aria-labelledby="error-boundary-title"
            className="w-full space-y-5 rounded-2xl border border-stone-200/90 bg-white p-6 text-center shadow-2xs"
          >
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </span>

            <div className="space-y-1.5">
              <h1
                id="error-boundary-title"
                className="text-lg font-bold text-stone-900"
              >
                Algo deu errado nesta tela
              </h1>
              <p className="text-sm leading-relaxed text-stone-600">
                Ocorreu um erro inesperado ao abrir esta página. Você pode
                tentar novamente ou voltar para o início.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={this.handleRetry}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover active:scale-[0.99] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Tentar novamente</span>
              </button>

              <button
                type="button"
                onClick={this.handleGoHome}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 shadow-2xs transition-colors hover:bg-stone-100 active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <Home className="h-4 w-4 text-brand" aria-hidden="true" />
                <span>Voltar para o início</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    )
  }
}

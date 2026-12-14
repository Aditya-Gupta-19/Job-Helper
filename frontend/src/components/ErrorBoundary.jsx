import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="text-center p-8 max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-error/10 flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">!</span>
          </div>
          <h1 className="text-2xl font-extrabold text-brand-dark mb-2">Something went wrong</h1>
          <p className="text-sm text-text-secondary mb-4">An unexpected error occurred. Please try refreshing the page.</p>
          {import.meta.env.DEV && (
            <pre className="text-sm text-error mb-4 max-w-lg whitespace-pre-wrap text-left bg-error/5 rounded-xl p-4">{this.state.error.message}</pre>
          )}
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 bg-brand text-white font-semibold rounded-xl hover:bg-brand-hover transition"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }
}

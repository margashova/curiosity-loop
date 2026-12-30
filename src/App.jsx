import { useState, useEffect, Component } from 'react'
import QuizView from './views/QuizView'
import QuizHistoryView from './views/QuizHistoryView'
import TopicsView from './views/TopicsView'
import Notice from './components/Notice'
import NotConfigured from './components/NotConfigured'
import { CrayonFilter, LoopMark, Underline } from './components/Drawings'
import { CategoriesProvider } from './lib/categories'
import { finishRemovals } from './lib/removals'
import { isConfigured } from './lib/supabase'

const NAV_TABS = [
  { id: 'quiz', label: 'Quiz' },
  { id: 'history', label: 'History' },
  { id: 'topics', label: 'Topics' },
]

class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  render() {
    if (this.state.error) {
      return <Notice title="Something went wrong">{this.state.error.message}</Notice>
    }
    return this.props.children
  }
}

export default function App() {
  // `visit` remounts the view, so tapping the open tab leaves a quiz and reloads.
  const [{ view, visit }, setPage] = useState({ view: 'quiz', visit: 0 })
  // A removal the last visit didn't finish shouldn't wait for the Topics tab.
  useEffect(() => { finishRemovals() }, [])
  const go = id => {
    setPage(prev => ({ view: id, visit: prev.visit + 1 }))
    window.scrollTo(0, 0)
  }

  return (
    <CategoriesProvider>
      <div className="app">
        <CrayonFilter />
        <div className="wrap" style={{ zIndex: 1 }}>
          <header className="header">
            <div className="brand">
              <LoopMark title="Curiosity Loop" width={44} height={30} strokeWidth={4} />
              <span className="display" aria-hidden="true">Curiosity Loop</span>
            </div>
            <nav className="nav" aria-label="Main">
              {NAV_TABS.map(tab => (
                <button key={tab.id} onClick={() => go(tab.id)} aria-current={view === tab.id ? 'page' : undefined}>
                  {tab.label}
                  {view === tab.id && <Underline />}
                </button>
              ))}
            </nav>
          </header>
          <ErrorBoundary key={visit}>
            {!isConfigured ? <NotConfigured />
              : view === 'quiz' ? <QuizView onHistory={() => go('history')} />
              : view === 'history' ? <QuizHistoryView />
              : <TopicsView />}
          </ErrorBoundary>
        </div>
      </div>
    </CategoriesProvider>
  )
}

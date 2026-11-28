import { Link } from 'react-router-dom'
import BottomNav from '../components/BottomNav.jsx'
import { RouteCard } from '../components/RouteCards.jsx'
import { CardSkeletons, EmptyState, ErrorState } from '../components/States.jsx'
import { useNetwork } from '../hooks/useNetwork.js'
import { useSavedRoutes } from '../hooks/useSavedRoutes.js'

// Routes saved on this device (localStorage). No account needed.
export default function Saved() {
  const { saved } = useSavedRoutes()
  const { data, error, loading, reload } = useNetwork()
  const routes = (data ?? []).filter((r) => saved.includes(r.id))

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col">
        <header className="shrink-0 px-4 pb-3 pt-5">
          <h1 className="font-display text-2xl font-bold tracking-tight">Saved routes</h1>
          <p className="mt-1 text-sm text-slate-600">Kept on this device. No account needed.</p>
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-4 pb-4">
          {loading && <CardSkeletons count={2} />}
          {!loading && error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && routes.length === 0 && (
            <EmptyState icon="bookmark" title="No saved routes yet">
              Open a route and tap “Save this route” to find it here.{' '}
              <Link to="/routes" className="font-semibold text-blue-700">
                Browse routes
              </Link>
            </EmptyState>
          )}
          {!loading &&
            !error &&
            routes.map((route, i) => (
              <RouteCard key={route.id} route={route} buses={route.buses} primary index={i} />
            ))}
        </div>
      </div>
      <BottomNav />
    </>
  )
}

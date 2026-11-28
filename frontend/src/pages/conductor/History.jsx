import { api } from '../../api/index.js'
import ConductorHeader from '../../components/ConductorHeader.jsx'
import { CrowdLabel } from '../../components/CrowdBars.jsx'
import { EmptyState, ErrorState, Loading } from '../../components/States.jsx'
import { useAsync } from '../../hooks/useAsync.js'
import { timeAgo } from '../../lib/clock.js'

export default function History() {
  const { data, error, loading, reload } = useAsync(() => api.myUpdates(20), [])
  const updates = (data?.updates ?? []).filter((u) => !u.undone)

  return (
    <>
      <ConductorHeader />
      <div className="flex flex-col gap-3 px-5 pb-6 pt-4">
        <h1 className="font-display text-[26px] font-bold tracking-tight">Your updates</h1>
        {loading && <Loading label="Loading your updates…" />}
        {!loading && error && <ErrorState error={error} onRetry={reload} />}
        {!loading && !error && updates.length === 0 && (
          <EmptyState icon="clock" title="No updates yet">
            Updates you publish will be listed here.
          </EmptyState>
        )}
        {updates.map((u) => (
          <div key={u.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-3.5 py-3">
            <div>
              <div className="text-[15px] font-bold">Near {u.nearStop}</div>
              <div className="mt-0.5 text-xs text-slate-600">{timeAgo(u.createdAt)}</div>
            </div>
            <CrowdLabel level={u.level} />
          </div>
        ))}
      </div>
    </>
  )
}

import { Outlet, useLocation } from 'react-router-dom'

// Passenger and conductor screens are designed for a phone (390px wide).
// On a bigger screen they sit in a centred phone-sized column.
// Keying on the path makes each new screen fade in.
export default function PhoneShell() {
  const { pathname } = useLocation()
  return (
    <div className="flex min-h-dvh justify-center bg-slate-200">
      <div className="relative flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-canvas shadow-2xl">
        <div key={pathname} className="page-in flex min-h-0 flex-1 flex-col">
          <Outlet />
        </div>
      </div>
    </div>
  )
}

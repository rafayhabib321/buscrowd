import { Outlet } from 'react-router-dom'

// Passenger and conductor screens are designed for a phone (390px wide).
// On a bigger screen they sit in a centred phone-sized column.
export default function PhoneShell() {
  return (
    <div className="flex min-h-dvh justify-center bg-slate-200">
      <div className="relative flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-canvas shadow-2xl">
        <Outlet />
      </div>
    </div>
  )
}

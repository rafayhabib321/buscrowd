import { Link } from 'react-router-dom'
import Icon from './Icon.jsx'
import { LogoMark, Wordmark } from './Logo.jsx'

export default function ConductorHeader() {
  return (
    <header className="flex shrink-0 items-center justify-between px-5 pt-5">
      <div className="flex items-center gap-2.5">
        <LogoMark />
        <div>
          <Wordmark className="block text-xl leading-[22px]" />
          <div className="text-xs text-slate-600">Conductor portal</div>
        </div>
      </div>
      <Link
        to="/conductor/profile"
        aria-label="Profile"
        className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white"
      >
        <Icon name="user" />
      </Link>
    </header>
  )
}

import Icon from './Icon.jsx'

export function LogoMark({ size = 38, className = '' }) {
  return (
    <div
      className={`flex items-center justify-center rounded-[11px] bg-blue-700 text-white ${className}`}
      style={{ width: size, height: size }}
    >
      <Icon name="bus" size={Math.round(size * 0.58)} />
    </div>
  )
}

export function Wordmark({ className = 'text-xl' }) {
  return (
    <span className={`font-display font-bold tracking-tight ${className}`}>
      Bus<span className="text-blue-700">Crowd</span>
    </span>
  )
}

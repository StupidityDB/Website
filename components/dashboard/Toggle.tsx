import type { JSX } from 'react'
interface ToggleProps {
  checked: boolean
  onChange: (_checked: boolean) => void
  label: string
  // Keep the label for screen readers only, when the surrounding text already explains the switch
  hideLabel?: boolean
}

export default function Toggle({ checked, onChange, label, hideLabel = false }: ToggleProps): JSX.Element {
  return (
    <label className='relative inline-flex items-center cursor-pointer group'>
      <input
        type='checkbox'
        role='switch'
        className='sr-only peer'
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <div
        className={`relative w-11 h-6 rounded-full transition-colors duration-200 ease-in-out peer-focus-visible:ring-2 peer-focus-visible:ring-blurple/60 ${checked ? 'bg-blurple' : 'bg-surface-5'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 bg-white rounded-full h-5 w-5 shadow transition-transform duration-200 ease-in-out ${checked ? 'translate-x-5' : 'translate-x-0'}`}
        />
      </div>
      <span className={hideLabel ? 'sr-only' : 'ml-3 text-sm font-normal text-slate-100'}>{label}</span>
    </label>
  )
}

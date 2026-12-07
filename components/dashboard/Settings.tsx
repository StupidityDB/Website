import Toggle from '@global/components/dashboard/Toggle'
import { getRDBSettings, setRDBSettings } from '@global/functions/RDBAPI'
import type { Settings } from '@global/functions/interface'
import { useToken } from '@global/functions/session'
import { notify } from '@global/functions/showToast'
import React, { type JSX } from 'react'

const Settings: React.FC = (): JSX.Element => {
  const token = useToken()

  const [checked, setChecked] = React.useState(false as boolean)
  const [saving, setSaving] = React.useState(false)
  const [settings, setSettings] = React.useState({} as Settings)

  React.useEffect(() => {
    if (!token) return
    let cancelled = false
    getRDBSettings({ token: token }).then((res) => {
      if (cancelled) return
      if (!res) {
        notify({ message: 'Could not load your settings.', type: 'error' })
        return
      }
      setSettings(res)
      setChecked(!res.opt)
    })
    return () => {
      cancelled = true
    }
  }, [token])

  function saveSettings(): void {
    if (!token) return
    setSaving(true)
    setRDBSettings({ settings: { opt: !checked }, token: token })
      .then((ok) => {
        if (ok) {
          notify({ message: 'Settings successfully saved', type: 'success' })
        } else {
          notify({ message: 'An unknown error has occurred', type: 'error' })
        }
      })
      .finally(() => setSaving(false))
  }

  return (
    <div className='flex flex-col gap-6 w-full max-w-2xl mx-auto'>
      {settings.DiscordID && (
        <>
          <div className='flex flex-col gap-1.5'>
            <h1 className='text-2xl sm:text-3xl font-bold text-white'>Settings</h1>
            <p className='text-sm sm:text-base text-slate-400 font-normal'>
              Control how ReviewDB works on your profile.
            </p>
          </div>

          <div className='card flex flex-col divide-y divide-white/5'>
            <div className='flex items-center justify-between gap-4 p-5'>
              <div className='flex flex-col gap-1 min-w-0'>
                <span className='font-semibold text-slate-100'>Let people review me</span>
                <span className='text-sm text-slate-400 font-normal'>
                  When disabled, your profile is opted out and nobody can leave new reviews on it.
                </span>
              </div>
              <Toggle onChange={setChecked} checked={checked} label='Let people review me' hideLabel />
            </div>
            <div className='flex justify-end p-4'>
              <button className='button text-sm' onClick={saveSettings} disabled={saving}>
                {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default Settings

'use client'

import React, { type JSX } from 'react'
import { useConfirm } from '@global/components/ConfirmProvider'
import { AdminFilters, getAdminFilters, updateAdminFilter } from '@global/functions/RDBAPI'
import { useToken } from '@global/functions/session'
import { notify } from '@global/functions/showToast'
import { useBusy } from '@global/functions/useBusy'

type FilterType = 'profane' | 'lightProfane' | 'ban'
const groups: { type: FilterType; title: string; key: keyof AdminFilters }[] = [
  { type: 'profane', title: 'Profane words', key: 'profaneWords' },
  { type: 'lightProfane', title: 'Light-profanity words', key: 'lightProfaneWords' },
  { type: 'ban', title: 'Auto-ban words', key: 'banWords' },
]

const FiltersPage = (): JSX.Element => {
  const token = useToken() || ''
  const confirm = useConfirm()
  const [filters, setFilters] = React.useState<AdminFilters | null>(null)
  const [words, setWords] = React.useState<Record<FilterType, string>>({ profane: '', lightProfane: '', ban: '' })
  const [busy, run] = useBusy()
  React.useEffect(() => {
    if (token) getAdminFilters({ token }).then(setFilters)
  }, [token])

  // Mirrors the API, which doesn't dedupe and removes only the first match
  const updateList = (key: keyof AdminFilters, change: (_list: string[]) => string[]): void => {
    setFilters((current) => current && { ...current, [key]: change(current[key] || []) })
  }

  const add = async (type: FilterType, key: keyof AdminFilters): Promise<void> => {
    const word = words[type].trim()
    if (!word) return
    if (filters?.[key]?.some((existing) => existing.toLowerCase() === word.toLowerCase())) {
      notify({ message: `"${word}" is already on this list.`, type: 'error' })
      return
    }
    await run(async () => {
      if (await updateAdminFilter({ word, type, token })) {
        setWords((current) => ({ ...current, [type]: '' }))
        updateList(key, (list) => [...list, word])
      } else notify({ message: 'Unable to add word.', type: 'error' })
    })
  }
  const remove = (word: string, type: FilterType, key: keyof AdminFilters): Promise<void> =>
    run(async () => {
      const message = `Remove "${word}" from this list?`
      if (!(await confirm({ title: 'Remove word', message, confirmText: 'Remove' }))) return
      if (await updateAdminFilter({ word, type, remove: true, token })) {
        updateList(key, (list) => {
          const index = list.indexOf(word)
          return index === -1 ? list : [...list.slice(0, index), ...list.slice(index + 1)]
        })
      } else notify({ message: 'Unable to remove word.', type: 'error' })
    })
  return (
    <>
      <h1 className='text-2xl font-bold text-white mb-5'>Word filters</h1>
      <div className='grid lg:grid-cols-3 gap-4'>
        {groups.map((group) => (
          <section key={group.type} className='card p-4'>
            <h2 className='font-semibold text-slate-100'>{group.title}</h2>
            <div className='flex flex-col sm:flex-row gap-2 my-3'>
              <input
                value={words[group.type]}
                onChange={(event) => setWords({ ...words, [group.type]: event.target.value })}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') void add(group.type, group.key)
                }}
                placeholder='Add word'
                aria-label={`Add to ${group.title.toLowerCase()}`}
                className='min-w-0 flex-1 bg-surface-3 border border-white/10 rounded px-2 py-2 text-sm text-slate-100'
              />
              <button
                disabled={busy}
                onClick={() => {
                  void add(group.type, group.key)
                }}
                className='button text-sm disabled:opacity-50'
              >
                Add
              </button>
            </div>
            <div className='flex flex-wrap gap-2'>
              {filters?.[group.key]?.map((word, index) => (
                <button
                  key={`${word}-${index}`}
                  disabled={busy}
                  onClick={() => {
                    void remove(word, group.type, group.key)
                  }}
                  title='Remove word'
                  className='max-w-full break-all px-2 py-1 text-xs rounded bg-white/5 text-slate-300 hover:bg-red-500/20 hover:text-red-300 disabled:opacity-50'
                >
                  {word} ×
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}
export default FiltersPage

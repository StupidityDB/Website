'use client'

import React from 'react'
import Image from 'next/image'
import { useConfirm } from '@global/components/ConfirmProvider'
import { AdminBadge, addAdminBadge, deleteAdminBadge, getAdminBadges } from '@global/functions/RDBAPI'
import { useToken } from '@global/functions/session'
import { notify } from '@global/functions/showToast'

const emptyBadge = { targetDiscordID: '', name: '', icon: '', redirectURL: '', type: 0, description: '' }

const BadgesPage = (): JSX.Element => {
  const token = useToken() || ''
  const confirm = useConfirm()
  const [badges, setBadges] = React.useState<AdminBadge[]>([])
  const [badge, setBadge] = React.useState(emptyBadge)
  const load = (): void => {
    getAdminBadges({ token }).then(setBadges)
  }
  React.useEffect(() => {
    if (token) load()
  }, [token])
  const add = async (event: React.FormEvent): Promise<void> => {
    event.preventDefault()
    if (await addAdminBadge({ badge, token })) {
      setBadge(emptyBadge)
      load()
    } else notify({ message: 'Unable to add badge.', type: 'error' })
  }
  const remove = async (id: number): Promise<void> => {
    if (!(await confirm({ title: 'Delete badge', message: 'Delete this badge?', confirmText: 'Delete' }))) return
    if (await deleteAdminBadge({ id, token })) setBadges((current) => current.filter((item) => item.id !== id))
    else notify({ message: 'Unable to delete badge.', type: 'error' })
  }
  return (
    <>
      <h1 className='text-2xl font-bold text-white'>Badge management</h1>
      <form onSubmit={add} className='card p-4 grid sm:grid-cols-2 gap-3 my-5'>
        {Object.entries(badge)
          .filter(([key]) => key !== 'type')
          .map(([key, value]) => (
            <input
              key={key}
              required={key !== 'redirectURL'}
              value={value}
              onChange={(event) => setBadge({ ...badge, [key]: event.target.value })}
              placeholder={key}
              className='min-w-0 bg-surface-3 border border-white/10 rounded px-3 py-2 text-slate-100'
            />
          ))}
        <input
          type='number'
          value={badge.type}
          onChange={(event) => setBadge({ ...badge, type: Number(event.target.value) })}
          placeholder='type'
          className='min-w-0 bg-surface-3 border border-white/10 rounded px-3 py-2 text-slate-100'
        />
        <button className='button w-full sm:w-auto justify-center'>Add badge</button>
      </form>
      <section className='card overflow-hidden'>
        {badges.map((item) => (
          <div key={item.id} className='p-3 border-b border-white/5 flex flex-wrap sm:flex-nowrap items-center gap-3'>
            <Image src={item.icon} alt='' width={28} height={28} className='object-contain flex-shrink-0' />
            <div className='flex-1 min-w-0'>
              <p className='text-slate-100 break-words'>{item.name}</p>
              <p className='text-xs text-slate-400 break-all'>
                {item.targetDiscordID} · {item.description}
              </p>
            </div>
            <button
              onClick={() => {
                void remove(item.id)
              }}
              className='w-full sm:w-auto text-left sm:text-right text-red-400 text-sm'
            >
              Delete
            </button>
          </div>
        ))}
      </section>
    </>
  )
}
export default BadgesPage

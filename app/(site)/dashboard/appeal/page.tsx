'use client'

import LoginFields from '@global/components/dashboard/LoginFields'
import { useConfirm } from '@global/components/ConfirmProvider'
import LabelledInput from '@global/components/LabelledInput'
import { submitRDBAppeal } from '@global/functions/RDBAPI'
import { useCurrentUser, useToken } from '@global/functions/session'
import { notify } from '@global/functions/showToast'
import React, { type JSX } from 'react'
import { UserType } from '@global/functions/constants'

const Home = (): JSX.Element => {
  const user = useCurrentUser()
  const token = useToken()
  const confirm = useConfirm()
  const [appealText, setAppealText] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)

  const isBanned = !!user?.banInfo || user?.type === UserType.Banned

  const submitAppeal = async (): Promise<void> => {
    if (!token) {
      notify({ type: 'error', message: 'You need to be logged in to submit an appeal' })
      return
    }
    if (!appealText.trim()) {
      notify({ type: 'error', message: 'Please write why you should be unbanned' })
      return
    }

    const confirmed = await confirm({
      title: 'Warning',
      confirmText: 'Submit',
      message: (
        <>
          <p>If you would like us to respond to your appeal, you must join our Discord server.</p>
          <a className='link' href='/discord' target='_blank'>
            You can join here
          </a>
        </>
      ),
    })
    if (!confirmed) return

    setSubmitting(true)
    const res = await submitRDBAppeal({ token, appealText: appealText.trim() })
    setSubmitting(false)
    if (res.success) {
      notify({ type: 'success', message: 'Appeal submitted successfully' })
    } else {
      notify({ type: 'error', message: res.message || 'Error submitting appeal' })
    }
  }

  if (!user) {
    return <LoginFields />
  }

  return (
    <>
      <div className='flex flex-col gap-6 w-full max-w-2xl mx-auto'>
        <div className='flex flex-col gap-1.5'>
          <h1 className='text-2xl sm:text-3xl font-bold text-white'>Appeal Ban</h1>
          <p className='text-sm sm:text-base text-slate-400 font-normal'>
            Banned from ReviewDB? Tell us why we should reconsider.
          </p>
        </div>

        {!isBanned && (
          <div className='flex items-center gap-3 rounded-lg border border-orange-500/30 bg-orange-500/10 text-orange-300 px-4 py-3 text-sm font-normal'>
            To submit an appeal you need to be banned — your account is in good standing.
          </div>
        )}

        <div className='card flex flex-col gap-5 p-5 sm:p-6'>
          <LabelledInput
            multiline
            required
            label='Why do you think you should be unbanned?'
            placeholder='Write a reason'
            onChange={(e) => setAppealText(e.target.value)}
          />
          <LabelledInput label='Your Discord username' inputValue={user?.username} />
          <LabelledInput label='Your Discord ID' inputValue={user?.discordID} />

          <button
            className='button self-end'
            title='Submit appeal'
            disabled={!isBanned || submitting}
            onClick={() => {
              void submitAppeal()
            }}
          >
            {submitting ? 'Submitting...' : 'Submit Appeal'}
          </button>
        </div>
      </div>
    </>
  )
}

export default Home

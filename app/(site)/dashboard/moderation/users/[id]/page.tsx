'use client'

export const runtime = 'edge'

import React from 'react'
import { useConfirm } from '@global/components/ConfirmProvider'
import { useParams } from 'next/navigation'
import { FaBan, FaCheck, FaTrash } from 'react-icons/fa'
import { AdminUser, deleteReview, getAdminUser, getAdminUserReviews, updateAdminUser } from '@global/functions/RDBAPI'
import { Review } from '@global/functions/interface'
import { useToken } from '@global/functions/session'
import { notify } from '@global/functions/showToast'
import { UserType } from '@global/functions/constants'
import Avatar from '@global/components/Avatar'
import { useBusy } from '@global/functions/useBusy'

const UserModerationPage = (): JSX.Element => {
  const { id } = useParams<{ id: string }>()
  const token = useToken() || ''
  const confirm = useConfirm()
  const [user, setUser] = React.useState<AdminUser | null>(null)
  const [reviews, setReviews] = React.useState<Review[]>([])
  const [reviewCount, setReviewCount] = React.useState(0)
  const [busy, run] = useBusy()

  React.useEffect(() => {
    if (!token) return
    getAdminUser({ id, token }).then(async (found) => {
      setUser(found)
      if (found) {
        const history = await getAdminUserReviews({ id: String(found.id), token })
        setReviews(history?.reviews || [])
        setReviewCount(history?.reviewCount || 0)
      }
    })
  }, [id, token])

  const setBanState = (banned: boolean): Promise<void> =>
    run(async () => {
      if (!user) return
      const confirmed = await confirm({
        title: banned ? 'Ban user' : 'Unban user',
        message: `${banned ? 'Ban' : 'Unban'} ${user.username}?`,
        confirmText: banned ? 'Ban' : 'Unban',
      })
      if (!confirmed) return
      const success = await updateAdminUser({
        user: { id: user.id, type: banned ? UserType.Banned : UserType.User },
        token,
      })
      if (success) setUser({ ...user, type: banned ? UserType.Banned : UserType.User })
      else notify({ message: 'Unable to update user.', type: 'error' })
    })
  const removeReview = (review: Review): Promise<void> =>
    run(async () => {
      const confirmed = await confirm({
        title: 'Delete review',
        message: 'Delete this review? This cannot be undone.',
        confirmText: 'Delete',
      })
      if (!confirmed) return
      const result = await deleteReview({ reviewID: review.id, discordID: review.sender.discordID, token })
      if (result?.success) {
        setReviews((current) => current.filter((item) => item.id !== review.id))
        setReviewCount((current) => current - 1)
      } else notify({ message: result?.message || 'Unable to remove review.', type: 'error' })
    })

  return (
    <>
      {!user ? (
        <p className='mt-6 text-slate-400'>Loading user or user not found.</p>
      ) : (
        <>
          <section className='card p-4 my-5 flex flex-col sm:flex-row sm:items-center gap-4'>
            <Avatar src={user.profile_photo} alt='' size={52} />
            <div className='flex-1 min-w-0'>
              <h1 className='text-xl font-bold text-white break-words'>{user.username}</h1>
              <p className='text-sm text-slate-400 break-all'>
                {user.discord_id} · {reviewCount} reviews written · reputation {user.reputation}
              </p>
            </div>
            {user.type === UserType.Banned ? (
              <button
                onClick={() => {
                  void setBanState(false)
                }}
                disabled={busy}
                className='button-success w-full sm:w-auto disabled:opacity-50'
              >
                <FaCheck />
                Unban
              </button>
            ) : (
              <button
                onClick={() => {
                  void setBanState(true)
                }}
                disabled={busy}
                className='button-danger w-full sm:w-auto disabled:opacity-50'
              >
                <FaBan />
                Ban
              </button>
            )}
          </section>
          <section className='card overflow-hidden'>
            <div className='px-4 py-3 border-b border-white/10 text-sm font-semibold text-slate-200'>
              Reviews written by this user
            </div>
            {reviews.length === 0 ? (
              <p className='p-4 text-sm text-slate-400'>No reviews written by this user.</p>
            ) : (
              reviews.map((review) => (
                <article key={review.id} className='p-4 border-b border-white/5 last:border-0 flex gap-3'>
                  <div className='flex-1 min-w-0'>
                    <p className='text-slate-200 whitespace-pre-wrap break-words'>{review.comment}</p>
                    <p className='mt-2 text-xs text-slate-400'>
                      #{review.id} · {new Date(review.timestamp * 1000).toLocaleString()}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      void removeReview(review)
                    }}
                    disabled={busy}
                    className='p-2 text-red-400 hover:bg-red-500/10 rounded self-start flex-shrink-0 disabled:opacity-50'
                    aria-label='Delete review'
                  >
                    <FaTrash />
                  </button>
                </article>
              ))
            )}
          </section>
        </>
      )}
    </>
  )
}

export default UserModerationPage

'use client'

import React, { type JSX } from 'react'
import Link from 'next/link'
import { FaChevronLeft, FaChevronRight, FaTrash } from 'react-icons/fa'
import { useConfirm } from '@global/components/ConfirmProvider'
import { AdminReport, banAdminUser, deleteReview, dismissAdminReports, getAdminReports } from '@global/functions/RDBAPI'
import { useToken } from '@global/functions/session'
import { notify } from '@global/functions/showToast'
import Avatar from '@global/components/Avatar'
import { useBusy } from '@global/functions/useBusy'

const PAGE_SIZE = 20
const CONCURRENCY = 4
type BanDays = 1 | 3 | 7 | 30
type DeleteOutcome = { ok: true } | { ok: false; banned: boolean; message: string }

// Runs `task` over `items` with at most CONCURRENCY requests in flight
async function runLimited<T>(items: T[], task: (_item: T) => Promise<boolean>): Promise<T[]> {
  const done: T[] = []
  const queue = [...items]
  const worker = async (): Promise<void> => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) {
      if (await task(item)) done.push(item)
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, worker))
  return done
}

const ReportsPage = (): JSX.Element => {
  const token = useToken() || ''
  const confirm = useConfirm()
  const [reports, setReports] = React.useState<AdminReport[]>([])
  const [hasMore, setHasMore] = React.useState(false)
  const [page, setPage] = React.useState(0)
  const [loading, setLoading] = React.useState(true)
  const [busy, run] = useBusy()
  const [banDays, setBanDays] = React.useState<Record<number, BanDays>>({})
  const [bulkBanDays, setBulkBanDays] = React.useState<BanDays>(1)
  const [selected, setSelected] = React.useState<number[]>([])

  const requestID = React.useRef(0)

  // One extra row tells us whether a next page exists. A quiet load keeps the current list on screen.
  const load = React.useCallback(
    async (quiet = false): Promise<void> => {
      if (!token) {
        setLoading(false)
        return
      }
      const request = ++requestID.current
      if (!quiet) setLoading(true)
      const next = await getAdminReports({ token, limit: PAGE_SIZE + 1, offset: page * PAGE_SIZE })
      if (request !== requestID.current) return
      if (!next) {
        notify({ message: 'Unable to load reports.', type: 'error' })
        setLoading(false)
        return
      }
      if (next.length === 0 && page > 0) {
        setPage(page - 1)
        return
      }
      const shown = next.slice(0, PAGE_SIZE)
      setReports(shown)
      setHasMore(next.length > PAGE_SIZE)
      setSelected((current) => (quiet ? current.filter((id) => shown.some((report) => report.id === id)) : []))
      setLoading(false)
    },
    [page, token],
  )

  React.useEffect(() => {
    void load()
  }, [load])

  const drop = (reportIDs: number[]): void => {
    setReports((current) => current.filter((report) => !reportIDs.includes(report.id)))
    setSelected((current) => current.filter((id) => !reportIDs.includes(id)))
  }

  // One action at a time, refetching before the lock lifts so offsets stay correct
  const act = (action: () => Promise<boolean>): Promise<void> =>
    run(async () => {
      if (await action()) await load(true)
    })
  const locked = busy || loading

  const deleteOne = async (report: AdminReport, ban?: BanDays): Promise<DeleteOutcome> => {
    if (ban) {
      const banResult = await banAdminUser({
        id: report.review.sender.discordID,
        reviewID: report.review.id,
        days: ban,
        token,
      })
      if (!banResult.success)
        return { ok: false, banned: false, message: banResult.message || 'Unable to ban the author.' }
    }
    const deleteResult = await deleteReview({
      reviewID: report.review.id,
      discordID: report.review.sender.discordID,
      token,
    })
    if (deleteResult.success) return { ok: true }
    return { ok: false, banned: !!ban, message: deleteResult.message || 'Unable to remove review.' }
  }

  const removeReview = (report: AdminReport, ban?: BanDays): Promise<void> =>
    act(async () => {
      const confirmed = await confirm({
        title: ban ? 'Delete review and ban author' : 'Delete review',
        message: ban
          ? `Delete this review and ban ${report.review.sender.username || 'its author'} for ${ban} day${ban === 1 ? '' : 's'}?`
          : 'Delete this review? This cannot be undone.',
        confirmText: ban ? 'Delete + ban' : 'Delete',
      })
      if (!confirmed) return false
      const outcome = await deleteOne(report, ban)
      if (!outcome.ok) {
        notify({
          message: outcome.banned
            ? `Author banned, but the review could not be deleted: ${outcome.message}`
            : outcome.message,
          type: 'error',
        })
        return outcome.banned
      }
      await dismissAdminReports({ reportIDs: [report.id], token })
      drop([report.id])
      notify({ message: ban ? 'Review removed and author banned.' : 'Review removed.', type: 'success' })
      return true
    })

  const dismiss = (reportIDs: number[]): Promise<void> =>
    act(async () => {
      if (!(await dismissAdminReports({ reportIDs, token }))) {
        notify({ message: 'Unable to dismiss reports.', type: 'error' })
        return false
      }
      drop(reportIDs)
      notify({
        message: reportIDs.length === 1 ? 'Report dismissed.' : `${reportIDs.length} reports dismissed.`,
        type: 'success',
      })
      return true
    })

  const applyBulkAction = (action: 'delete' | 'deleteAndBan'): Promise<void> =>
    act(async () => {
      const targets = reports.filter((report) => selected.includes(report.id) && !report.review.missing)
      if (targets.length === 0) return false
      const confirmed = await confirm({
        title: action === 'deleteAndBan' ? 'Delete reviews and ban authors' : 'Delete reviews',
        message:
          action === 'deleteAndBan'
            ? `Delete ${targets.length} review${targets.length === 1 ? '' : 's'} and ban their authors for ${bulkBanDays} day${bulkBanDays === 1 ? '' : 's'}?`
            : `Delete ${targets.length} review${targets.length === 1 ? '' : 's'}? This cannot be undone.`,
        confirmText: action === 'deleteAndBan' ? 'Delete + ban' : 'Delete',
      })
      if (!confirmed) return false
      const completed = await runLimited(targets, (report) =>
        deleteOne(report, action === 'deleteAndBan' ? bulkBanDays : undefined).then((outcome) => outcome.ok),
      )
      if (completed.length > 0) {
        const completedIDs = completed.map((report) => report.id)
        await dismissAdminReports({ reportIDs: completedIDs, token })
        drop(completedIDs)
      }
      const failed = targets.length - completed.length
      notify(
        failed > 0
          ? { message: `${failed} of ${targets.length} review actions failed.`, type: 'error' }
          : { message: `${completed.length} review${completed.length === 1 ? '' : 's'} removed.`, type: 'success' },
      )
      return true
    })

  const toggleSelected = (id: number): void => {
    setSelected((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]))
  }

  const toggleAll = (): void => {
    setSelected((current) => (current.length === reports.length ? [] : reports.map((report) => report.id)))
  }

  return (
    <>
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6'>
        <div>
          <h1 className='text-2xl font-bold text-white'>Reports queue</h1>
          <p className='text-sm text-slate-400 mt-1'>Recent reports, newest first.</p>
        </div>
      </div>
      {reports.length > 0 && (
        <div className='flex items-center gap-2 mb-3 text-sm text-slate-400'>
          <input
            type='checkbox'
            checked={selected.length === reports.length}
            onChange={toggleAll}
            aria-label='Select all reports on this page'
            className='h-4 w-4 accent-blurple'
          />
          Select all on this page
        </div>
      )}
      {selected.length > 0 && (
        <div className='card px-4 py-3 mb-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2'>
          <span className='text-sm text-slate-300 sm:mr-auto'>{selected.length} selected</span>
          <button
            disabled={locked}
            onClick={() => {
              void dismiss(selected)
            }}
            className='w-full sm:w-auto px-3 py-2 rounded text-sm bg-slate-700 hover:bg-slate-600 text-white disabled:opacity-50'
          >
            Dismiss
          </button>
          <button
            disabled={locked}
            onClick={() => {
              void applyBulkAction('delete')
            }}
            className='w-full sm:w-auto px-3 py-2 rounded text-sm bg-red-700 hover:bg-red-600 text-white disabled:opacity-50'
          >
            Delete reviews
          </button>
          <div className='flex gap-2 w-full sm:w-auto'>
            <select
              value={bulkBanDays}
              onChange={(event) => setBulkBanDays(Number(event.target.value) as BanDays)}
              className='flex-1 sm:flex-none bg-surface-2 border border-white/10 rounded px-2 py-2 text-sm text-slate-200'
              aria-label='Bulk ban duration'
            >
              <option value={1}>1 day</option>
              <option value={3}>3 days</option>
              <option value={7}>1 week</option>
              <option value={30}>1 month</option>
            </select>
            <button
              disabled={locked}
              onClick={() => {
                void applyBulkAction('deleteAndBan')
              }}
              className='flex-1 sm:flex-none px-3 py-2 rounded text-sm bg-red-600 hover:bg-red-500 text-white disabled:opacity-50'
            >
              Delete + ban
            </button>
          </div>
        </div>
      )}
      <section className='card overflow-hidden'>
        {loading ? (
          <p className='p-5 text-slate-400'>Loading reports…</p>
        ) : reports.length === 0 ? (
          <p className='p-5 text-slate-400'>No reports on this page.</p>
        ) : (
          reports.map((report) => (
            <article key={report.id} className='p-4 border-b border-white/5 last:border-0'>
              <div className='flex gap-3 min-w-0'>
                <input
                  type='checkbox'
                  checked={selected.includes(report.id)}
                  onChange={() => toggleSelected(report.id)}
                  aria-label={`Select report ${report.id}`}
                  className='mt-3 h-4 w-4 flex-shrink-0 accent-blurple'
                />
                <Avatar src={report.review.sender.profilePhoto} alt='' size={40} />
                <div className='flex-1 min-w-0'>
                  <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                    <Link
                      href={`/dashboard/moderation/users/${report.review.sender.discordID}`}
                      className='font-semibold text-slate-100 hover:underline break-all'
                    >
                      {report.review.sender.username || 'Deleted user'}
                    </Link>
                    <span className='text-xs text-slate-400'>
                      reported {new Date(report.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className='mt-1 text-slate-200 whitespace-pre-wrap break-words'>{report.review.comment}</p>
                  <p className='mt-2 text-xs text-orange-300'>
                    Report #{report.id} from {report.reporter.username} · Review #{report.reviewID}
                  </p>
                </div>
              </div>
              <div className='grid grid-cols-2 gap-2 mt-4 sm:hidden'>
                {!report.review.missing && (
                  <>
                    <Link
                      href={`/dashboard/moderation/users/${report.review.sender.discordID}`}
                      className='rounded-lg bg-white/5 px-3 py-2.5 text-center text-sm text-slate-200'
                    >
                      Inspect author
                    </Link>
                    <button
                      disabled={locked}
                      onClick={() => {
                        void removeReview(report)
                      }}
                      className='rounded-lg bg-red-500/10 px-3 py-2.5 text-sm text-red-300 disabled:opacity-50'
                    >
                      Delete review
                    </button>
                    <select
                      value={banDays[report.id] || 1}
                      onChange={(event) =>
                        setBanDays((current) => ({ ...current, [report.id]: Number(event.target.value) as BanDays }))
                      }
                      className='rounded-lg border border-white/10 bg-surface-2 px-3 py-2.5 text-sm text-slate-200'
                      aria-label='Ban duration'
                    >
                      <option value={1}>Ban for 1 day</option>
                      <option value={3}>Ban for 3 days</option>
                      <option value={7}>Ban for 1 week</option>
                      <option value={30}>Ban for 1 month</option>
                    </select>
                    <button
                      disabled={locked}
                      onClick={() => {
                        void removeReview(report, banDays[report.id] || 1)
                      }}
                      className='rounded-lg bg-red-600 px-3 py-2.5 text-sm text-white disabled:opacity-50'
                    >
                      Delete + ban
                    </button>
                  </>
                )}
                <button
                  disabled={locked}
                  onClick={() => {
                    void dismiss([report.id])
                  }}
                  className={`${report.review.missing ? 'col-span-2' : ''} rounded-lg bg-slate-700 px-3 py-2.5 text-sm text-slate-200 disabled:opacity-50`}
                >
                  Dismiss report
                </button>
              </div>
              <div className='hidden sm:flex items-center justify-end gap-1 mt-3'>
                {!report.review.missing && (
                  <>
                    <Link
                      href={`/dashboard/moderation/users/${report.review.sender.discordID}`}
                      className='px-2 py-1.5 rounded text-xs text-slate-300 hover:bg-white/10'
                    >
                      Author
                    </Link>
                    <button
                      disabled={locked}
                      onClick={() => {
                        void removeReview(report)
                      }}
                      className='p-1.5 text-red-400 hover:bg-red-500/10 rounded disabled:opacity-50'
                      title='Delete review'
                      aria-label='Delete review'
                    >
                      <FaTrash size={13} />
                    </button>
                    <select
                      value={banDays[report.id] || 1}
                      onChange={(event) =>
                        setBanDays((current) => ({ ...current, [report.id]: Number(event.target.value) as BanDays }))
                      }
                      className='bg-surface-2 border border-white/10 rounded px-1 py-1.5 text-xs text-slate-200'
                      aria-label='Ban duration'
                    >
                      <option value={1}>1d</option>
                      <option value={3}>3d</option>
                      <option value={7}>7d</option>
                      <option value={30}>30d</option>
                    </select>
                    <button
                      disabled={locked}
                      onClick={() => {
                        void removeReview(report, banDays[report.id] || 1)
                      }}
                      className='px-2 py-1.5 rounded text-xs bg-red-600 hover:bg-red-700 text-white disabled:opacity-50'
                    >
                      Delete + ban
                    </button>
                  </>
                )}
                <button
                  disabled={locked}
                  onClick={() => {
                    void dismiss([report.id])
                  }}
                  className='px-2 py-1.5 rounded text-xs text-slate-400 hover:bg-white/10 hover:text-slate-200 disabled:opacity-50'
                >
                  Dismiss
                </button>
              </div>
            </article>
          ))
        )}
      </section>
      <div className='flex items-center justify-between gap-2 mt-4'>
        <button
          disabled={page === 0 || locked}
          onClick={() => setPage((value) => value - 1)}
          className='button-secondary px-3'
        >
          <FaChevronLeft />
          <span className='hidden sm:inline'>Previous</span>
        </button>
        <span className='text-sm text-slate-400 text-center'>Page {page + 1}</span>
        <button
          disabled={!hasMore || locked}
          onClick={() => setPage((value) => value + 1)}
          className='button-secondary px-3'
        >
          <span className='hidden sm:inline'>Next</span>
          <FaChevronRight />
        </button>
      </div>
    </>
  )
}

export default ReportsPage

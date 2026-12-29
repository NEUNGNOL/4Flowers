import { motion } from 'motion/react'
import { useEffect, useState } from 'react'

import { useAuth } from '../hooks/useAuth'

export function UserSelectScreen() {
  const { users, loadEntryUsers, selectEntryUser } = useAuth()
  const [loading, setLoading] = useState(true)
  const [submittingId, setSubmittingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    loadEntryUsers()
      .catch(() => {
        if (active) {
          setError('사용자 목록을 불러오지 못했어요.')
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [loadEntryUsers])

  async function handleSelect(profileId: string) {
    if (submittingId) {
      return
    }

    setSubmittingId(profileId)
    setError(null)
    try {
      await selectEntryUser(profileId)
    } catch {
      setError('본인을 선택하지 못했어요. 다시 시도해 주세요.')
      setSubmittingId(null)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-10">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm text-center"
      >
        <p className="text-xs tracking-[0.24em] text-[#887362]">YOU ARE</p>
        <h1 className="mt-5 font-serif text-3xl text-[#40372f]">
          당신의 이름을 선택해 주세요
        </h1>

        {loading ? (
          <p className="mt-10 text-sm text-[#806b59]">이름을 불러오는 중...</p>
        ) : (
          <div className="mt-10 space-y-3">
            {users.map((user) => (
              <button
                key={user.id}
                type="button"
                disabled={submittingId !== null}
                onClick={() => void handleSelect(user.id)}
                className="w-full border-b border-[#d0baa3] px-3 py-4 text-left font-serif text-lg text-[#4c4037] disabled:opacity-50"
              >
                {submittingId === user.id ? '선택하는 중...' : user.name}
              </button>
            ))}
          </div>
        )}

        <p role="alert" className="mt-6 min-h-6 text-sm text-[#9a5d53]">
          {error}
        </p>
      </motion.section>
    </main>
  )
}

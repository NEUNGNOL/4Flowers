import { motion } from 'motion/react'
import { useState } from 'react'

import { useAuth } from '../hooks/useAuth'

export function LoginScreen() {
  const { selectedUserName, startPersonalAuth } = useAuth()
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleAuth() {
    if (submitting) {
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await startPersonalAuth()
    } catch {
      setError('본인 인증을 시작하지 못했어요. 다시 시도해 주세요.')
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-10">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm text-center"
      >
        <p className="text-xs tracking-[0.24em] text-[#887362]">
          PERSONAL AUTH
        </p>
        <h1 className="mt-5 font-serif text-3xl text-[#40372f]">
          본인 인증
        </h1>
        <p className="mt-5 leading-7 text-[#736253]">
          {selectedUserName ?? '선택한 사용자'}님을 확인하기 위해
          <br />
          외부 인증을 진행해 주세요.
        </p>

        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleAuth()}
          className="mt-10 w-full border border-[#b49d84] px-5 py-4 text-sm tracking-[0.12em] text-[#54463d] disabled:opacity-50"
        >
          {submitting ? '인증 창을 여는 중...' : 'Google로 본인 인증'}
        </button>

        <p role="alert" className="mt-5 min-h-6 text-sm text-[#9a5d53]">
          {error}
        </p>
      </motion.section>
    </main>
  )
}

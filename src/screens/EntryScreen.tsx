import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'

import { FlowerPetals } from '../components/FlowerPetals'
import { useAuth } from '../hooks/useAuth'

export function EntryScreen() {
  const { verifyEntryKey } = useAuth()
  const [entryKey, setEntryKey] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shakeCount, setShakeCount] = useState(0)
  const [showPetals, setShowPetals] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) {
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      await verifyEntryKey(entryKey)
      setShowPetals(true)
      await new Promise((resolve) => window.setTimeout(resolve, 900))
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          && typeof caughtError.cause === 'string'
          ? caughtError.cause
          : caughtError instanceof Error
            ? caughtError.message
            : '입장 요청을 처리하지 못했어요.'
      setError(message)
      setShakeCount((count) => count + 1)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-6 py-10">
      {showPetals ? <FlowerPetals /> : null}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="w-full max-w-sm text-center"
      >
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.8 }}
          className="mb-10 text-sm tracking-[0.22em] text-[#7f6d5c]"
        >
          December, 2026.
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.42, duration: 0.8 }}
          className="font-serif text-[2rem] leading-[1.65] text-[#40372f]"
        >
          우리만의 이야기를 시작하려면
          <br />
          비밀의 단어를 입력해 주세요.
        </motion.h1>

        <motion.form
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.75, duration: 0.8 }}
          onSubmit={handleSubmit}
          className="mt-12"
        >
          <motion.div
            key={shakeCount}
            animate={
              shakeCount > 0
                ? { x: [0, -9, 9, -6, 6, 0] }
                : { x: 0 }
            }
            transition={{ duration: 0.38 }}
          >
            <input
              type="password"
              value={entryKey}
              onChange={(event) => setEntryKey(event.target.value)}
              placeholder="비밀의 단어"
              autoComplete="off"
              disabled={submitting}
              aria-label="비밀의 단어"
              className="w-full border-0 border-b border-[#b49d84] bg-transparent px-1 py-4 text-center text-lg text-[#40372f] outline-none placeholder:text-[#a69380] focus:border-[#765b48]"
            />
          </motion.div>

          <p
            role="alert"
            className="mt-4 min-h-6 text-sm text-[#9a5d53]"
          >
            {error}
          </p>

          <button
            type="submit"
            disabled={submitting || entryKey.trim().length === 0}
            className="mt-6 text-sm tracking-[0.18em] text-[#665449] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? '입장하는 중...' : '입장하기'}
          </button>
        </motion.form>
      </motion.section>
    </main>
  )
}

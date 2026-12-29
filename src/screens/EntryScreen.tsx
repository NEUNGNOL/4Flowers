import { motion } from 'motion/react'
import { useRef, useState, type FormEvent } from 'react'

import { FlowerPetals } from '../components/FlowerPetals'
import { useAuth } from '../hooks/useAuth'

export function EntryScreen() {
  const { verifyEntryKey } = useAuth()
  const input = useRef<HTMLInputElement>(null)
  const composing = useRef(false)
  const pending = useRef(false)
  const [visible, setVisible] = useState(false)
  const [hasText, setHasText] = useState(false)
  const canMask =
    typeof CSS !== 'undefined'
    && CSS.supports('-webkit-text-security', 'disc')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shakeCount, setShakeCount] = useState(0)
  const [showPetals, setShowPetals] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current || composing.current) {
      return
    }

    const entryKey = input.current?.value.trim().normalize('NFC')
    if (!entryKey) {
      return
    }

    pending.current = true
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
      setError(
        caughtError instanceof Error
          && caughtError.message === 'RATE_LIMITED'
          && typeof caughtError.cause === 'string'
          ? caughtError.cause
          : caughtError instanceof Error
            && caughtError.message === 'RATE_LIMITED'
            ? '입장이 잠시 제한됐어요. 잠시 후 다시 시도해 주세요.'
            : message,
      )
      composing.current = false
      setHasText(false)
      setShakeCount((count) => count + 1)
    } finally {
      pending.current = false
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
          WE SURVIVED 2026
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.42, duration: 0.8 }}
          className="break-keep [overflow-wrap:anywhere] font-serif text-[clamp(1.55rem,7vw,2rem)] leading-[1.65] text-[#40372f]"
        >
          극비 문서를 열람 및 수정을 위해
          <br />
          팀 코드를 입력해 주세요.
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
              ref={input}
              type={canMask || visible ? 'text' : 'password'}
              lang="ko"
              inputMode="text"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              style={
                canMask && !visible
                  ? { WebkitTextSecurity: 'disc' } as React.CSSProperties
                  : undefined
              }
              onChange={(event) =>
                setHasText(Boolean(event.currentTarget.value.trim()))
              }
              onCompositionStart={() => {
                composing.current = true
              }}
              onCompositionEnd={(event) => {
                composing.current = false
                setHasText(Boolean(event.currentTarget.value.trim()))
              }}
              onKeyDown={(event) => {
                if (
                  event.key === 'Enter'
                  && (
                    composing.current
                    || event.nativeEvent.isComposing
                    || event.nativeEvent.keyCode === 229
                  )
                ) {
                  event.preventDefault()
                }
              }}
              placeholder="팀 코드"
              autoComplete="off"
              disabled={submitting}
              aria-label="팀 코드"
              className="w-full border-0 border-b border-[#b49d84] bg-transparent px-1 py-4 text-center text-lg text-[#40372f] outline-none placeholder:text-[#a69380] focus:border-[#765b48]"
            />
          </motion.div>

          <button
            type="button"
            disabled={submitting}
            aria-pressed={visible}
            onClick={() => setVisible((value) => !value)}
            className="mt-2 px-3 py-2 text-sm text-[#756556]"
          >
            {visible ? '입력한 단어 숨기기' : '입력한 단어 보기'}
          </button>

          <p
            role="alert"
            className="mt-4 min-h-6 text-sm text-[#9a5d53]"
          >
            {error}
          </p>

          <button
            type="submit"
            disabled={submitting || !hasText}
            className="mt-6 text-sm tracking-[0.18em] text-[#665449] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? '입장하는 중...' : '열람하기'}
          </button>
        </motion.form>
      </motion.section>
    </main>
  )
}

import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'

import { useAuth } from '../hooks/useAuth'

export function InviteCodeScreen() {
  const {
    selectedSlot,
    registerParticipant,
  } = useAuth()
  const [inviteCode, setInviteCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) {
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await registerParticipant(inviteCode)
    } catch {
      setError('초대 코드를 확인해 주세요.')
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
        <p className="text-xs tracking-[0.22em] text-[#938579]">
          ONE-TIME INVITE
        </p>
        <h1 className="break-keep [overflow-wrap:anywhere] mt-5 font-serif text-3xl text-[#51483F]">
          개인별 초대 코드
        </h1>
        <p className="mt-6 leading-8 text-[#938579]">
          선택한 이름은 등록 후 변경할 수 없으니.
          <br />
          증신차리고 선택하십시오.
        </p>
        <p className="mt-5 font-serif text-xl text-[#A67C70]">
          {selectedSlot?.name}
        </p>

        <form onSubmit={handleSubmit} className="mt-10">
          <input
            type="password"
            value={inviteCode}
            onChange={(event) => setInviteCode(event.target.value)}
            placeholder="초대 코드"
            autoComplete="off"
            disabled={submitting}
            className="w-full border-0 border-b border-[#B49D84] bg-transparent px-1 py-4 text-center outline-none"
          />
          <p role="alert" className="mt-4 min-h-6 text-sm text-[#A67C70]">
            {error}
          </p>
          <button
            type="submit"
            disabled={submitting || inviteCode.trim().length === 0}
            className="mt-5 border-b border-[#A67C70] pb-1 text-sm text-[#A67C70] disabled:opacity-40"
          >
            {submitting ? '등록하는 중...' : '등록하기'}
          </button>
        </form>
      </motion.section>
    </main>
  )
}

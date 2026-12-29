import { motion } from 'motion/react'
import { useEffect, useState } from 'react'

import { useAuth } from '../hooks/useAuth'

export function RegistrationScreen() {
  const {
    participantSlots,
    loadParticipantSlots,
    selectParticipantSlot,
  } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    loadParticipantSlots()
      .catch(() => {
        if (active) {
          setError('등록 정보를 불러오지 못했어요.')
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
  }, [loadParticipantSlots])

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-10">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm text-center"
      >
        <p className="text-xs tracking-[0.22em] text-[#938579]">
          WELCOME, SURVIVOR
        </p>
        <h1 className="break-keep [overflow-wrap:anywhere] mt-5 font-serif text-3xl text-[#51483F]">
          하-아~?
        </h1>
        <p className="mt-6 leading-8 text-[#938579]">
          극비 문서 수정을 위해
          <br />
          당신이 누구인지 알려주세요.
        </p>

        {loading ? (
          <p className="mt-10 text-sm text-[#938579]">이름을 불러오는 중...</p>
        ) : (
          <div className="mt-10 space-y-3">
            {participantSlots.map((slot) => (
              <button
                key={slot.slot_id}
                type="button"
                disabled={slot.claimed}
                onClick={() => selectParticipantSlot(slot.slot_id)}
                className="w-full border-b border-[#D7C8B6] px-3 py-4 text-left font-serif text-lg text-[#51483F] disabled:cursor-not-allowed disabled:text-[#B8ADA2]"
              >
                {slot.name}
                {slot.claimed ? (
                  <span className="float-right text-xs">등록 완료</span>
                ) : null}
              </button>
            ))}
          </div>
        )}

        <p role="alert" className="mt-6 min-h-6 text-sm text-[#A67C70]">
          {error}
        </p>
      </motion.section>
    </main>
  )
}

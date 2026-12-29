import { motion } from 'motion/react'

import { useAuth } from '../hooks/useAuth'

export function RegistrationSuccessScreen() {
  const { selectedSlot, completeRegistration } = useAuth()

  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm text-center"
      >
        <p className="text-xs tracking-[0.22em] text-[#938579]">
          REGISTRATION COMPLETE
        </p>
        <h1 className="break-keep [overflow-wrap:anywhere] mt-6 font-serif text-3xl text-[#51483F]">
          자 시작해볼까, {selectedSlot?.name}!
        </h1>
        <button
          type="button"
          onClick={completeRegistration}
          className="mt-10 border-b border-[#A67C70] pb-1 text-sm text-[#A67C70]"
        >
          극비 문서를 수정하시오.
        </button>
      </motion.section>
    </main>
  )
}

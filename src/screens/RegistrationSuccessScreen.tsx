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
        <h1 className="mt-6 font-serif text-3xl text-[#51483F]">
          환영해, {selectedSlot?.name}!
        </h1>
        <button
          type="button"
          onClick={completeRegistration}
          className="mt-10 border-b border-[#A67C70] pb-1 text-sm text-[#A67C70]"
        >
          이야기를 시작해요
        </button>
      </motion.section>
    </main>
  )
}

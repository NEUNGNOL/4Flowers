import { motion } from 'motion/react'

export function AuthLoadingScreen() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="text-center"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
          className="mx-auto h-7 w-7 rounded-full border border-[#ad957d] border-t-transparent"
        />
        <p className="mt-5 text-sm text-[#756556]">인증을 확인하고 있어요...</p>
      </motion.div>
    </main>
  )
}

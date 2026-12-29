import { motion } from 'motion/react'

interface EndingScreenProps {
  onBack(): void
}

export function EndingScreen({ onBack }: EndingScreenProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#F8F4EC] px-6 text-center">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-sm"
      >
        <p className="text-xs tracking-[0.22em] text-[#938579]">ENDING</p>
        <h1 className="mt-6 font-serif text-3xl leading-relaxed text-[#51483F]">
          네 송이의 꽃이 피어났어요.
        </h1>
        <p className="mt-7 leading-8 text-[#938579]">
          마지막 선물은 다음 단계에서 펼쳐질 거예요.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-10 border-b border-[#A67C70] pb-1 text-sm text-[#A67C70]"
        >
          편지함으로 돌아가기
        </button>
      </motion.section>
    </main>
  )
}

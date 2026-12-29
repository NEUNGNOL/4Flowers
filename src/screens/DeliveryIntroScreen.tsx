import { motion } from 'motion/react'
import { useEffect, useState } from 'react'

const lines = [
  '2026년 12월 31일.',
  '올해의 마지막 밤,',
  '당신에게 편지가 도착했습니다.',
  '생존자들 기억 속에서',
  '당신은 어떤 모습이었을까요?',
  '당신을 생각하며 고른 사진 한 장,',
  '노래 한 곡,',
  '그리고 마음을 담은 편지.',
  '이제 그 마음을 만나러 가볼까요?',
] as const

interface DeliveryIntroScreenProps {
  letterCount: number
  onContinue(): void
}

export function DeliveryIntroScreen({
  letterCount,
  onContinue,
}: DeliveryIntroScreenProps) {
  const [visibleCount, setVisibleCount] = useState(0)

  useEffect(() => {
    if (visibleCount >= lines.length) {
      return
    }

    const timer = window.setTimeout(
      () => setVisibleCount((count) => count + 1),
      visibleCount === 0 ? 500 : 380,
    )
    return () => window.clearTimeout(timer)
  }, [visibleCount])

  return (
    <main className="min-h-dvh overflow-y-auto bg-[#F8F4EC] px-4 py-14 text-center">
      <p className="text-xs tracking-[0.22em] text-[#938579]">
        LETTERS ARRIVED
      </p>
      <section className="mx-auto mt-14 max-w-sm font-serif text-[clamp(1rem,0.5rem+2.5vw,1.125rem)] leading-[1.85] space-y-1 break-keep text-balance [overflow-wrap:anywhere] text-[#51483F]">
        {lines.map((line, index) => (
          <motion.p
            key={line}
            initial={{ opacity: 0, y: 8 }}
            animate={
              index < visibleCount
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 8 }
            }
            transition={{ duration: 0.7 }}
          >
            {line}
          </motion.p>
        ))}
      </section>

      {visibleCount >= lines.length ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto mt-10 max-w-sm"
        >
          <p className="text-sm text-[#938579]">
            {letterCount > 0
              ? `${letterCount}통의 편지가 도착했어요.`
              : '아직 도착한 편지가 없어요.'}
          </p>
          <button
            type="button"
            onClick={onContinue}
            className="mt-7 border-b border-[#A67C70] pb-1 text-sm text-[#A67C70]"
          >
            도착한 편지 확인하기
          </button>
        </motion.div>
      ) : null}
    </main>
  )
}

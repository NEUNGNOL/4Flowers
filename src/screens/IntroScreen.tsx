import { motion } from 'motion/react'
import { useEffect, useState } from 'react'

import { MusicPlayer } from '../components/MusicPlayer'
import { introContent } from '../config/intro'

interface IntroScreenProps {
  onComplete(): void
}

export function IntroScreen({ onComplete }: IntroScreenProps) {
  const [visibleCount, setVisibleCount] = useState(0)

  useEffect(() => {
    if (visibleCount >= introContent.lines.length) return

    const timer = window.setTimeout(
      () => setVisibleCount((count) => count + 1),
      visibleCount === 0 ? 650 : 420,
    )
    return () => window.clearTimeout(timer)
  }, [visibleCount])

  return (
    <main className="min-h-dvh overflow-y-auto bg-[#F8F4EC] px-4 pt-2 pb-[calc(3rem+env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={onComplete}
        className="ml-auto block min-h-11 px-2 text-sm tracking-[0.14em] text-[#938579]"
      >
        건너뛰기
      </button>

      <MusicPlayer />
      <motion.header
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="mx-auto max-w-sm text-center"
      >
        <p className="text-xs tracking-[0.22em] text-[#938579]">
          {introContent.title}
        </p>
        <p className="mt-2 font-serif text-sm text-[#938579]">
          {introContent.date}
        </p>
      </motion.header>

      <section className="mx-auto mt-6 max-w-sm text-center font-serif text-[clamp(1rem,0.5rem+2.5vw,1.125rem)] leading-[1.85] space-y-1 break-keep text-balance [overflow-wrap:anywhere] text-[#51483F]">
        {introContent.lines.map((line, index) => (
          <motion.p
            key={line}
            initial={{ opacity: 0, y: 7 }}
            animate={
              index < visibleCount
                ? { opacity: 1, y: 0 }
                : { opacity: 0, y: 7 }
            }
            transition={{ duration: 0.7 }}
            className={index === introContent.lines.length - 1 ? 'mt-7 text-[#A67C70]' : ''}
          >
            {line}
          </motion.p>
        ))}
      </section>

      {visibleCount >= introContent.lines.length ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
        >
          <button
            type="button"
            onClick={onComplete}
            className="mx-auto mt-5 block rounded-full bg-[#855649] px-7 py-3 text-sm text-white"
          >
            편지 쓰러 가기 →
          </button>
        </motion.div>
      ) : null}
    </main>
  )
}

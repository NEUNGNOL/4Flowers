import { motion } from 'motion/react'
import { useEffect, useState } from 'react'

import { MusicPlayer } from '../components/MusicPlayer'
import { introContent } from '../config/intro'

interface IntroScreenProps {
  onComplete(): void
  onReplay(): void
}

export function IntroScreen({ onComplete, onReplay }: IntroScreenProps) {
  const [visibleCount, setVisibleCount] = useState(0)

  useEffect(() => {
    if (visibleCount >= introContent.lines.length) {
      const timer = window.setTimeout(onComplete, 1100)
      return () => window.clearTimeout(timer)
    }

    const timer = window.setTimeout(
      () => setVisibleCount((count) => count + 1),
      visibleCount === 0 ? 650 : 420,
    )
    return () => window.clearTimeout(timer)
  }, [onComplete, visibleCount])

  return (
    <main className="min-h-dvh overflow-y-auto bg-[#F8F4EC] px-6 py-12">
      <button
        type="button"
        onClick={onComplete}
        className="fixed right-5 top-5 z-20 text-xs tracking-[0.14em] text-[#938579]"
      >
        건너뛰기
      </button>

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

      <section className="mx-auto mt-14 max-w-sm text-center font-serif text-lg leading-[2.15] text-[#51483F]">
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
            className={index === 11 ? 'mt-7 text-[#A67C70]' : ''}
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
          <MusicPlayer />
          <button
            type="button"
            onClick={onReplay}
            className="mx-auto mt-4 block text-xs text-[#938579]"
          >
            인트로 다시 보기
          </button>
        </motion.div>
      ) : null}
    </main>
  )
}

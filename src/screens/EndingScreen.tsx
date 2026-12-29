import { motion, useReducedMotion } from 'motion/react'

import { FlowerIllustration } from '../components/FlowerIllustration'
import { MusicPlayer } from '../components/MusicPlayer'
import { useAuth } from '../hooks/useAuth'

interface EndingScreenProps {
  onBack(): void
}

export function EndingScreen({ onBack }: EndingScreenProps) {
  const { users, selectedProfileId } = useAuth()
  const reduce = useReducedMotion()
  const friends = users.filter((user) => user.id !== selectedProfileId)
  const me = users.find((user) => user.id === selectedProfileId)
  const flowers = me ? [...friends, me] : friends
  const angles = [-47, 47, -23, 23, 0]

  return (
    <main className="min-h-dvh bg-[#F8F4EC] px-5 py-12 text-center text-[#51483F]">
      <p className="text-xs tracking-[0.24em] text-[#85675D]">
        31 DECEMBER 2026
      </p>
      <div
        className="relative mx-auto my-6 h-48 w-72 max-w-full"
        aria-hidden="true"
      >
        <div className="absolute inset-0 rounded-[50%] bg-[radial-gradient(ellipse,#F3E2D1,transparent_70%)]" />
        {flowers.map((flower, index) => (
          <motion.div
            key={flower.id}
            initial={{ opacity: 0, y: reduce ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reduce ? 0 : 0.6,
              delay: reduce ? 0 : index * 0.4,
            }}
            className="absolute inset-0"
          >
            <div
              className="mx-auto w-48 origin-[50%_78%]"
              style={{
                transform: `rotate(${angles[index] ?? 0}deg)`,
              }}
            >
              <FlowerIllustration
                flowerName={flower.flowerName}
                color={flower.themeColor}
                className="w-full drop-shadow-sm"
              />
            </div>
          </motion.div>
        ))}
        <svg
          className="absolute bottom-3 left-1/2 w-20 -translate-x-1/2"
          viewBox="0 0 80 48"
          fill="none"
          stroke="#A45B51"
          strokeWidth="3"
        >
          <path d="M40 17C-5 -17 1 35 40 17C84 -14 79 35 40 17L28 44M40 17L55 40" />
        </svg>
      </div>
      <h1 className="break-keep [overflow-wrap:anywhere] font-serif text-2xl">
        예쁜나이 25살
      </h1>
      <p className="mx-auto my-5 max-w-sm text-sm leading-7 text-[#865D50]">
        {flowers.map((flower) => flower.name).join(' · ')}
      </p>
      <p className="font-serif leading-8">
        올해도 내 곁에 있어 줘서 고마워.
        <br />
        내년에도 우리, 같이 살아남자.
      </p>
      <MusicPlayer />
      <button
        type="button"
        onClick={onBack}
        className="mt-3 p-3 text-sm text-[#80534B] underline underline-offset-4"
      >
        편지함으로 돌아가기
      </button>
    </main>
  )
}

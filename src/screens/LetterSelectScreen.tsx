import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'

import { Envelope, type EnvelopeStatus } from '../components/Envelope'
import { useAuth } from '../hooks/useAuth'

interface LetterSelectScreenProps {
  onReplayIntro(): void
}

const draftStatuses: EnvelopeStatus[] = [
  'unwritten',
  'draft',
  'unwritten',
  'sealed',
]

export function LetterSelectScreen({
  onReplayIntro,
}: LetterSelectScreenProps) {
  const { users, selectedProfileId } = useAuth()
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [completedDraftCount] = useState(2)

  const receivers = useMemo(
    () => users.filter((user) => user.id !== selectedProfileId).slice(0, 4),
    [selectedProfileId, users],
  )

  return (
    <main className="relative min-h-dvh overflow-hidden bg-[#F8F4EC] px-5 py-10">
      <button
        type="button"
        onClick={onReplayIntro}
        className="absolute left-5 top-5 text-xs text-[#938579]"
      >
        인트로 다시 보기
      </button>

      <AnimatePresence>
        {selectedIndex === null ? (
          <motion.section
            key="selection"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mx-auto max-w-sm pt-8"
          >
            <header className="text-center">
              <p className="text-xs tracking-[0.18em] text-[#938579]">
                A LETTER FOR YOU
              </p>
              <h1 className="mt-4 font-serif text-2xl text-[#51483F]">
                마음을 담을 꽃을 선택해 주세요
              </h1>
            </header>

            <div className="mt-9 grid grid-cols-2 gap-x-3 gap-y-5">
              {receivers.map((receiver, index) => (
                <Envelope
                  key={receiver.id}
                  name={receiver.name}
                  status={draftStatuses[index]}
                  index={index}
                  onSelect={() => setSelectedIndex(index)}
                />
              ))}
            </div>

            <p className="mt-7 text-center font-serif text-sm text-[#938579]">
              {completedDraftCount} / 4 통의 마음을 담았어요.
            </p>
          </motion.section>
        ) : (
          <motion.section
            key="temporary-write"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex min-h-[calc(100dvh-5rem)] items-center justify-center"
          >
            <motion.div
              initial={{ y: 70, scale: 0.92 }}
              animate={{ y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 180, damping: 18 }}
              className="w-full max-w-sm"
            >
              <div className="min-h-[360px] border border-[#D7C8B6] bg-[#FFFCF6] px-7 py-9 shadow-[0_18px_50px_rgba(81,72,63,0.12)]">
                <p className="text-xs tracking-[0.16em] text-[#938579]">
                  LETTER
                </p>
                <h2 className="mt-5 font-serif text-2xl text-[#51483F]">
                  To. {receivers[selectedIndex]?.name}
                </h2>
                <p className="mt-7 font-serif leading-8 text-[#938579]">
                  편지 작성 화면은 다음 단계에서 연결됩니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                className="mt-7 block w-full text-sm text-[#938579]"
              >
                봉투 선택으로 돌아가기
              </button>
            </motion.div>
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  )
}

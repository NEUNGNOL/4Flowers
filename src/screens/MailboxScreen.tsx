import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'

import { Envelope } from '../components/Envelope'
import { FlowerIllustration } from '../components/FlowerIllustration'
import type { IncomingLetter } from '../types/mailbox'

interface MailboxScreenProps {
  letters: IncomingLetter[]
  onOpen(letter: IncomingLetter): void
  onEnding(): void
}

function isMockMode() {
  return import.meta.env.DEV
    && import.meta.env.VITE_USE_REAL_AUTH !== 'true'
}

export function MailboxScreen({
  letters,
  onOpen,
  onEnding,
}: MailboxScreenProps) {
  const [skipAnimation, setSkipAnimation] = useState(false)
  const [selectedLetter, setSelectedLetter] = useState<IncomingLetter | null>(null)
  const allRead = letters.length > 0
    && letters.every((letter) => letter.isRead)

  const slots = useMemo(
    () => Array.from({ length: 4 }, (_, index) => letters[index] ?? null),
    [letters],
  )

  function handleOpen(letter: IncomingLetter) {
    setSelectedLetter(letter)
    window.setTimeout(() => onOpen(letter), skipAnimation ? 0 : 1500)
  }

  return (
    <main className="relative min-h-dvh overflow-hidden bg-[#F8F4EC] px-5 py-10">
      <AnimatePresence mode="wait">
        {selectedLetter ? (
          <motion.section
            key="opening"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex min-h-[80dvh] items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0.9, y: 70 }}
              animate={{ scale: 1.15, y: 0 }}
              transition={{ duration: skipAnimation ? 0 : 1.1 }}
              className="w-full max-w-sm"
            >
              <Envelope
                incoming
                name={selectedLetter.senderName}
                flowerName={selectedLetter.senderFlowerName}
                themeColor={selectedLetter.senderThemeColor}
                status={selectedLetter.isRead ? 'read' : 'sealed'}
                index={0}
                onSelect={() => undefined}
              />
            </motion.div>
          </motion.section>
        ) : (
          <motion.section
            key="mailbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mx-auto max-w-sm pt-8"
          >
            <header className="text-center">
              <p className="text-xs tracking-[0.18em] text-[#938579]">
                LETTERS FOR YOU
              </p>
              <h1 className="mt-4 font-serif text-2xl text-[#51483F]">
                나에게 도착한 마음
              </h1>
            </header>

            <button
              type="button"
              onClick={() => setSkipAnimation((value) => !value)}
              className="mt-5 text-xs text-[#938579]"
            >
              연출 {skipAnimation ? '끄기' : '건너뛰기'}
            </button>

            {isMockMode() ? (
              <button
                type="button"
                onClick={() => {
                  sessionStorage.setItem('4flowers-mock-event-open', 'true')
                  window.location.reload()
                }}
                className="ml-3 text-xs text-[#A67C70]"
              >
                개봉 상태 전환
              </button>
            ) : null}

            <div className="mt-5 grid grid-cols-2 gap-x-2 gap-y-3">
              {slots.map((letter, index) =>
                letter ? (
                  <Envelope
                    incoming
                    key={letter.id}
                    name={letter.senderName}
                    flowerName={letter.senderFlowerName}
                    themeColor={letter.senderThemeColor}
                    status={letter.isRead ? 'read' : 'sealed'}
                    index={index}
                    onSelect={() => handleOpen(letter)}
                  />
                ) : (
                  <div
                    key={`empty-${index}`}
                    className="aspect-[4/5] border border-dashed border-[#D7C8B6]/70 opacity-45"
                  >
                    <FlowerIllustration
                      className="h-full w-full opacity-30"
                    />
                  </div>
                ),
              )}
            </div>

            {letters.length === 0 ? (
              <p className="mt-8 text-center font-serif text-sm text-[#938579]">
                아직 도착한 편지가 없어요.
              </p>
            ) : null}

            {allRead ? (
              <button
                type="button"
                onClick={onEnding}
                className="mt-8 w-full border-b border-[#A67C70] pb-1 text-sm text-[#A67C70]"
              >
                마지막 선물 열어보기
              </button>
            ) : null}
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  )
}

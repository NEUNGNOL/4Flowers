import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'

import { FlowerIllustration } from '../components/FlowerIllustration'
import { YouTubePlayer } from '../components/YouTubePlayer'
import type { IncomingLetter } from '../types/mailbox'

interface LetterReadScreenProps {
  letter: IncomingLetter
  photoUrl: string | null
  onBack(): void
}

function extractYouTubeId(value: string) {
  const trimmed = value.trim()
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed
  }

  try {
    const url = new URL(trimmed)
    if (url.hostname === 'youtu.be') {
      return url.pathname.slice(1).split('/')[0] ?? null
    }

    if (
      url.hostname.endsWith('youtube.com')
      || url.hostname.endsWith('youtube-nocookie.com')
    ) {
      if (url.pathname.startsWith('/shorts/')) {
        return url.pathname.split('/')[2] ?? null
      }

      if (url.pathname.startsWith('/embed/')) {
        return url.pathname.split('/')[2] ?? null
      }

      return url.searchParams.get('v')
    }
  } catch {
    return null
  }

  return null
}

export function LetterReadScreen({
  letter,
  photoUrl,
  onBack,
}: LetterReadScreenProps) {
  const [expandedPhoto, setExpandedPhoto] = useState(false)
  const youtubeId = useMemo(
    () => letter.youtubeId ? extractYouTubeId(letter.youtubeId) : null,
    [letter.youtubeId],
  )

  return (
    <main className="min-h-dvh overflow-y-auto bg-[#F8F4EC] px-5 pb-24 pt-7">
      <header className="mx-auto flex max-w-sm items-center justify-between">
        <button type="button" onClick={onBack} className="text-sm text-[#938579]">
          편지함으로
        </button>
        <p className="text-xs tracking-[0.16em] text-[#938579]">A LETTER</p>
      </header>

      <article className="mx-auto mt-8 max-w-sm">
        <div className="flex items-center gap-4">
          <FlowerIllustration
            flowerName={letter.senderFlowerName}
            color={letter.senderThemeColor}
            className="h-20 w-20"
          />
          <div>
            <p className="text-xs tracking-[0.14em] text-[#938579]">FROM.</p>
            <h1 className="mt-1 font-serif text-2xl text-[#51483F]">
              {letter.senderName}
            </h1>
          </div>
        </div>

        {youtubeId ? (
          <section className="mt-10">
            <h2 className="font-serif text-lg text-[#51483F]">
              너에게 들려주고 싶은 노래
            </h2>
            <YouTubePlayer
              youtubeId={youtubeId}
              title={`${letter.senderName}님의 편지 음악`}
            />
          </section>
        ) : null}

        {photoUrl ? (
          <section className="mt-10">
            <h2 className="font-serif text-lg text-[#51483F]">
              우리의 2026
            </h2>
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 18, rotate: -2 }}
              animate={{ opacity: 1, y: 0, rotate: -1 }}
              transition={{ duration: 0.8 }}
              onClick={() => setExpandedPhoto(true)}
              className="mt-5 w-full rotate-[-1deg] bg-[#FFFCF6] p-3 shadow-[0_14px_34px_rgba(81,72,63,0.16)]"
            >
              <img
                src={photoUrl}
                alt={`${letter.senderName}님이 첨부한 편지 사진`}
                className="max-h-[420px] w-full object-contain"
              />
            </motion.button>
          </section>
        ) : null}

        <section className="mt-12 bg-[#FFFCF6]/80 px-6 py-9 shadow-[0_12px_40px_rgba(81,72,63,0.08)]">
          <p className="text-xs tracking-[0.14em] text-[#938579]">TO.</p>
          <h2 className="mt-2 font-serif text-xl text-[#51483F]">
            {letter.receiverName}
          </h2>
          <p className="mt-8 whitespace-pre-wrap font-serif text-lg leading-[2.15] text-[#51483F]">
            {letter.content}
          </p>
          <footer className="mt-12 border-t border-[#D7C8B6] pt-5 text-right">
            <p className="text-xs tracking-[0.14em] text-[#938579]">2026.12</p>
            <p className="mt-2 font-serif text-[#51483F]">
              From. {letter.senderName}
            </p>
          </footer>
        </section>
      </article>

      <AnimatePresence>
        {expandedPhoto && photoUrl ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="button"
            tabIndex={0}
            onClick={() => setExpandedPhoto(false)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setExpandedPhoto(false)
              }
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#51483F]/80 p-4"
          >
            <img
              src={photoUrl}
              alt="확대된 편지 사진"
              className="max-h-[92dvh] max-w-full object-contain"
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </main>
  )
}

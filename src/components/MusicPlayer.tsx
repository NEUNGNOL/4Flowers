import { useState } from 'react'

import { introMusic } from '../config/intro'
import { YouTubePlayer } from './YouTubePlayer'

export function MusicPlayer() {
  const [open, setOpen] = useState(false)

  return (
    <section className="mx-auto w-full max-w-sm py-5 text-center">
      <p className="text-xs tracking-[0.16em] text-[#938579]">
        함께 듣는 노래
      </p>
      <p className="mt-2 font-serif text-base text-[#51483F]">
        {introMusic.title}
      </p>

      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="rounded-full border border-[#D7C8B6] bg-[#FFFCF6] px-5 py-3 font-serif text-sm text-[#754C40]"
      >
        {open ? '음악 닫기' : `♫  ${introMusic.title}`}
      </button>
      {open ? (
        <div className="mt-3">
          <YouTubePlayer
            youtubeId={introMusic.youtubeId}
            title={introMusic.title}
          />
        </div>
      ) : null}
    </section>
  )
}

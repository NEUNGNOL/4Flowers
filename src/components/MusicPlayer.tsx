import { motion } from 'motion/react'
import { useState } from 'react'

import { introMusic } from '../config/intro'

export function MusicPlayer() {
  const [started, setStarted] = useState(false)
  const youtubeUrl = `https://www.youtube.com/watch?v=${introMusic.youtubeId}`

  return (
    <section className="mx-auto w-full max-w-sm py-5 text-center">
      <p className="text-xs tracking-[0.16em] text-[#938579]">
        함께 듣는 노래
      </p>
      <p className="mt-2 font-serif text-base text-[#51483F]">
        {introMusic.title}
      </p>

      {started ? (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 180 }}
          className="mt-4 overflow-hidden"
        >
          <iframe
            title={introMusic.title}
            src={`https://www.youtube-nocookie.com/embed/${introMusic.youtubeId}?autoplay=1&rel=0`}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </motion.div>
      ) : (
        <button
          type="button"
          onClick={() => setStarted(true)}
          className="mt-5 border-b border-[#A67C70] pb-1 text-sm text-[#A67C70]"
        >
          음악 듣기
        </button>
      )}

      <a
        href={youtubeUrl}
        target="_blank"
        rel="noreferrer"
        className="mt-3 block text-xs text-[#938579] underline underline-offset-4"
      >
        외부 재생이 차단되면 YouTube에서 열기
      </a>
    </section>
  )
}

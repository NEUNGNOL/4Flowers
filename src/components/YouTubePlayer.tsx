import { useState } from 'react'

interface YouTubePlayerProps {
  youtubeId: string
  title: string
  compact?: boolean
}

export function YouTubePlayer({
  youtubeId,
  title,
  compact = false,
}: YouTubePlayerProps) {
  const [play, setPlay] = useState(false)
  const [missing, setMissing] = useState(false)

  return (
    <div>
      {play ? (
        <iframe
          title={title}
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?playsinline=1&autoplay=1&rel=0`}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className={compact ? 'aspect-video min-h-[200px] w-full border-0' : 'aspect-video min-h-[210px] w-full border-0'}
        />
      ) : (
        <button
          type="button"
          aria-label={`${title} 재생`}
          onClick={() => setPlay(true)}
          className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-[#ede2d5]"
        >
          {!missing ? (
            <img
              src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`}
              alt=""
              onError={() => setMissing(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : null}
          <span className="relative rounded-full bg-[#51483F]/85 px-5 py-3 text-sm text-white">
            ▶ 노래 듣기
          </span>
        </button>
      )}
      <a
        href={`https://www.youtube.com/watch?v=${youtubeId}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 block py-2 text-sm text-[#80534b] underline"
      >
        YouTube에서 열기 ↗
      </a>
    </div>
  )
}

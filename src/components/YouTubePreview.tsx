import { YouTubePlayer } from './YouTubePlayer'

interface YouTubePreviewProps {
  youtubeId: string | null
}

export function YouTubePreview({ youtubeId }: YouTubePreviewProps) {
  if (!youtubeId || !/^[\w-]{11}$/.test(youtubeId)) {
    return null
  }

  return (
    <YouTubePlayer
      key={youtubeId}
      youtubeId={youtubeId}
      title="편지에 담은 노래"
      compact
    />
  )
}

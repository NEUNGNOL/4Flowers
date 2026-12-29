import { AnimatePresence, motion } from 'motion/react'

interface YouTubePreviewProps {
  youtubeId: string | null
}

export function YouTubePreview({ youtubeId }: YouTubePreviewProps) {
  return (
    <AnimatePresence>
      {youtubeId ? (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 192 }}
          exit={{ opacity: 0, height: 0 }}
          className="mt-4 overflow-hidden"
        >
          <iframe
            title="편지에 담은 YouTube 영상 미리보기"
            src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
            allow="encrypted-media; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

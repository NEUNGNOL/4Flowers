import { motion } from 'motion/react'

import { FlowerIllustration } from './FlowerIllustration'

export type EnvelopeStatus =
  | 'unwritten'
  | 'draft'
  | 'sealed'
  | 'read'

interface EnvelopeProps {
  name: string
  flowerName?: string
  themeColor?: string
  status: EnvelopeStatus
  index: number
  onSelect(): void
}

const statusText: Record<EnvelopeStatus, string> = {
  unwritten: '미작성',
  draft: '임시 저장',
  sealed: '봉인 완료',
  read: '열람 완료',
}

export function Envelope({
  name,
  flowerName,
  themeColor,
  status,
  index,
  onSelect,
}: EnvelopeProps) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 18, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        delay: 0.18 * index,
        type: 'spring',
        stiffness: 260,
        damping: 18,
      }}
      whileHover={{ scale: 1.025 }}
      whileTap={{ scale: 0.97 }}
      onClick={onSelect}
      className="relative isolate aspect-[1.4/1] w-full overflow-visible text-left"
      aria-label={`${name}에게 편지 쓰기, ${statusText[status]}`}
    >
      <div className="absolute inset-x-1 bottom-1 top-1 rotate-[0.25deg] bg-[#FFFCF6] shadow-[0_14px_34px_rgba(81,72,63,0.16)]" />
      <div className="absolute inset-x-2 bottom-2 top-2 overflow-hidden bg-[#F1E4D3]">
        {status === 'draft' ? (
          <motion.div
            initial={{ y: 14 }}
            animate={{ y: 4 }}
            className="absolute inset-x-4 top-2 h-24 border border-[#D7C8B6] bg-[#FFF9ED]"
          />
        ) : null}

        {status === 'sealed' ? (
          <div className="absolute right-5 top-16 h-9 w-9 rounded-full border-4 border-double border-[#9A5F59] bg-[#A67C70] opacity-90" />
        ) : null}

        <div
          className="absolute inset-x-0 bottom-0 h-[58%]"
          style={{
            clipPath: 'polygon(0 0, 50% 46%, 100% 0, 100% 100%, 0 100%)',
            background:
              'linear-gradient(135deg, #F7EADD 0%, #E7D8C6 100%)',
          }}
        />
        <div className="absolute inset-0 border border-[#D7C8B6]/45" />
      </div>

      <div
        className="absolute inset-x-2 top-2 h-[58%] origin-top bg-[#F2E5D7]"
        style={{
          clipPath: 'polygon(0 0, 50% 62%, 100% 0)',
        }}
      />
      <motion.div
        initial={{ rotate: -8, y: -2 }}
        animate={{ rotate: -8, y: -2 }}
        className="pointer-events-none absolute -right-1 top-1 z-20 h-[78%] w-[35%]"
      >
        <FlowerIllustration
          flowerName={flowerName}
          color={themeColor}
          className="h-full w-full drop-shadow-[0_4px_5px_rgba(81,72,63,0.18)]"
        />
        <div className="absolute bottom-[18%] left-[12%] h-3 w-10 -rotate-12 rounded-[2px] bg-[#E8DCC6]/75" />
      </motion.div>

      <div className="absolute bottom-4 left-5 z-30 max-w-[58%]">
        <p className="font-serif text-lg leading-tight text-[#51483F]">
          To. {name}
        </p>
        <p className="mt-1 text-[10px] tracking-[0.12em] text-[#938579]">
          {statusText[status]}
        </p>
      </div>

      {status === 'sealed' ? (
        <div className="absolute bottom-3 right-4 z-40 h-10 w-10 rounded-full border-4 border-double border-[#8F514D] bg-[#A67C70] shadow-md" />
      ) : null}
    </motion.button>
  )
}

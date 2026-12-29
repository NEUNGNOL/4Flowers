import { motion } from 'motion/react'

import { FlowerIllustration } from './FlowerIllustration'

export type EnvelopeStatus = 'unwritten' | 'draft' | 'sealed'

interface EnvelopeProps {
  name: string
  status: EnvelopeStatus
  index: number
  onSelect(): void
}

const statusText: Record<EnvelopeStatus, string> = {
  unwritten: '미작성',
  draft: '임시 저장',
  sealed: '봉인 완료',
}

export function Envelope({
  name,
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
        delay: 0.15 * index,
        type: 'spring',
        stiffness: 260,
        damping: 18,
      }}
      whileHover={{ scale: 1.025 }}
      whileTap={{ scale: 0.97 }}
      onClick={onSelect}
      className="relative aspect-[4/5] w-full overflow-hidden text-left"
      aria-label={`${name}에게 편지 쓰기, ${statusText[status]}`}
    >
      <div className="absolute inset-x-2 bottom-3 top-8 bg-[#FFFCF6] shadow-[0_12px_35px_rgba(81,72,63,0.12)]">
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

        <div className="absolute inset-0 flex flex-col items-center justify-end pb-5">
          <FlowerIllustration
            color={index % 2 === 0 ? '#A67C70' : '#A6AE95'}
            className="h-16 w-16"
          />
          <p className="mt-2 font-serif text-lg text-[#51483F]">To. {name}</p>
          <p className="mt-1 text-[11px] tracking-[0.12em] text-[#938579]">
            {statusText[status]}
          </p>
        </div>
      </div>

      <div
        className="absolute inset-x-2 top-8 h-[45%] origin-top bg-[#E7D8C6]"
        style={{
          clipPath: 'polygon(0 0, 50% 62%, 100% 0)',
        }}
      />
      <div
        className="absolute inset-x-2 bottom-3 h-[56%] border border-[#D7C8B6] bg-[#F1E4D3]"
        style={{
          clipPath: 'polygon(0 0, 50% 42%, 100% 0, 100% 100%, 0 100%)',
        }}
      />
      <div className="absolute inset-x-2 bottom-3 top-8 border border-[#D7C8B6]" />
    </motion.button>
  )
}

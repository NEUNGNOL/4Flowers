import { motion } from 'motion/react'

export function WelcomeCard() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, ease: 'easeOut' }}
      className="w-full max-w-md rounded-[2rem] border border-[#d8c5a8] bg-[#fffaf0]/90 p-8 text-center shadow-[0_24px_70px_rgba(91,67,45,0.14)]"
      aria-labelledby="welcome-title"
    >
      <div
        aria-hidden="true"
        className="mx-auto mb-5 h-16 w-16 rounded-full bg-[#d8a99b]/35"
      />
      <p className="mb-2 text-sm font-medium tracking-[0.24em] text-[#876f5d]">
        4 FLOWERS
      </p>
      <h1
        id="welcome-title"
        className="text-3xl font-semibold leading-tight text-[#3f342c]"
      >
        따뜻한 이야기가
        <br />
        피어나는 곳
      </h1>
      <p className="mt-5 leading-7 text-[#6f6258]">
        편지와 추억, 그리고 추천 음악을
        <br />
        함께 나누는 공간을 준비하고 있습니다.
      </p>
      <div className="mt-7 rounded-2xl bg-[#f3e5ce] px-4 py-3 text-sm text-[#725f50]">
        초기 개발 화면 · 로컬에서 바로 실행 가능합니다
      </div>
    </motion.section>
  )
}

import { motion } from 'motion/react'

const petals = [
  { left: '12%', delay: 0, duration: 1.1, drift: 42 },
  { left: '28%', delay: 0.12, duration: 1.25, drift: -28 },
  { left: '48%', delay: 0.04, duration: 1.18, drift: 34 },
  { left: '68%', delay: 0.18, duration: 1.3, drift: -38 },
  { left: '84%', delay: 0.08, duration: 1.15, drift: 26 },
]

export function FlowerPetals() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0">
      {petals.map((petal, index) => (
        <motion.span
          key={`${petal.left}-${index}`}
          initial={{ opacity: 0, y: '-10vh', x: 0, rotate: 0 }}
          animate={{
            opacity: [0, 0.85, 0.65, 0],
            y: '112vh',
            x: [0, petal.drift, -petal.drift * 0.35],
            rotate: [0, 170, 360],
          }}
          transition={{
            duration: petal.duration,
            delay: petal.delay,
            ease: 'easeInOut',
          }}
          className="absolute top-0 h-3 w-2 rounded-[70%_30%_70%_30%] bg-[#d8a99b]"
          style={{ left: petal.left }}
        />
      ))}
    </div>
  )
}

import type { CSSProperties } from 'react'

interface FlowerIllustrationProps {
  color?: string
  className?: string
}

export function FlowerIllustration({
  color = '#A67C70',
  className = '',
}: FlowerIllustrationProps) {
  const style = { '--flower-color': color } as CSSProperties

  return (
    <svg
      viewBox="0 0 120 120"
      role="img"
      aria-label="수채화 꽃 일러스트"
      className={className}
      style={style}
    >
      <g fill="none" stroke="#7F826F" strokeWidth="2">
        <path d="M60 94 C60 72 58 54 60 38" />
        <path d="M60 78 C48 69 42 70 37 62 C48 60 55 67 60 78Z" />
        <path d="M60 84 C73 75 79 76 83 68 C72 66 65 73 60 84Z" />
      </g>
      <g fill="var(--flower-color)" opacity="0.82">
        <ellipse cx="60" cy="24" rx="14" ry="23" />
        <ellipse cx="60" cy="44" rx="14" ry="23" />
        <ellipse cx="43" cy="34" rx="14" ry="23" transform="rotate(-55 43 34)" />
        <ellipse cx="77" cy="34" rx="14" ry="23" transform="rotate(55 77 34)" />
        <ellipse cx="45" cy="20" rx="14" ry="23" transform="rotate(-28 45 20)" />
        <ellipse cx="75" cy="20" rx="14" ry="23" transform="rotate(28 75 20)" />
      </g>
      <circle cx="60" cy="34" r="10" fill="#D7C07C" />
    </svg>
  )
}

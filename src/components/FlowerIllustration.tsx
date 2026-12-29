import type { CSSProperties } from 'react'

interface FlowerIllustrationProps {
  color?: string
  className?: string
  flowerName?: string
}

export function FlowerIllustration({
  color = '#A67C70',
  className = '',
  flowerName = 'Germander',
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
      {['Tulip Tree', '튤립나무'].includes(flowerName) ? (
        <g fill="var(--flower-color)" opacity="0.9">
          <path d="M60 18 C38 18 42 48 60 58 C78 48 82 18 60 18Z" />
          <path d="M60 18 C47 28 48 48 60 58 C72 48 73 28 60 18Z" fill="#E08A58" />
          <circle cx="60" cy="46" r="6" fill="#D7C07C" />
        </g>
      ) : ['Elder Flower', '엘더'].includes(flowerName) ? (
        <g fill="var(--flower-color)" opacity="0.95">
          {[30, 44, 58, 72, 86].map((cx, index) => (
            <g key={cx} transform={`translate(${cx - 60} ${index % 2 === 0 ? -8 : 2})`}>
              <circle cx="60" cy="28" r="9" />
              <circle cx="50" cy="34" r="9" />
              <circle cx="70" cy="34" r="9" />
              <circle cx="60" cy="42" r="9" />
            </g>
          ))}
        </g>
      ) : ['Oxalis', '괭이밥'].includes(flowerName) ? (
        <g>
          <g fill="var(--flower-color)" opacity="0.95">
            {[0, 90, 180, 270].map((angle) => (
              <ellipse
                key={angle}
                cx="60"
                cy="25"
                rx="12"
                ry="18"
                transform={`rotate(${angle} 60 34)`}
              />
            ))}
          </g>
          <g fill="#A6AE95" opacity="0.7">
            <path d="M60 72 C38 50 32 66 60 88 C88 66 82 50 60 72Z" />
            <path d="M60 72 C38 66 36 82 60 96 C84 82 82 66 60 72Z" />
          </g>
        </g>
      ) : ['Double Cherry Blossom', '겹벚꽃'].includes(flowerName) ? (
        <g fill="var(--flower-color)" opacity="0.88">
          {[0, 72, 144, 216, 288].map((angle) => (
            <ellipse
              key={angle}
              cx="60"
              cy="24"
              rx="17"
              ry="25"
              transform={`rotate(${angle} 60 34)`}
            />
          ))}
          {[0, 72, 144, 216, 288].map((angle) => (
            <ellipse
              key={`inner-${angle}`}
              cx="60"
              cy="30"
              rx="10"
              ry="16"
              transform={`rotate(${angle} 60 34)`}
              fill="#F1CBD2"
            />
          ))}
        </g>
      ) : (
        <g fill="var(--flower-color)" opacity="0.88">
          {[24, 38, 52, 66, 80].map((cx, index) => (
            <g key={cx}>
              <circle cx={cx} cy={24 + (index % 2) * 10} r="9" />
              <circle cx={cx - 7} cy={34 + (index % 2) * 8} r="8" />
              <circle cx={cx + 7} cy={34 + (index % 2) * 8} r="8" />
            </g>
          ))}
        </g>
      )}
      {flowerName !== 'Oxalis' ? <circle cx="60" cy="34" r="7" fill="#D7C07C" /> : null}
    </svg>
  )
}

import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'

interface LetterPhotoPickerProps {
  photoFile: File | null
  initialPhotoUrl?: string | null
  onChange(file: File | null): void
  disabled?: boolean
}

export function LetterPhotoPicker({
  photoFile,
  initialPhotoUrl,
  onChange,
  disabled = false,
}: LetterPhotoPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const previewUrl = useMemo(
    () =>
      photoFile
        ? URL.createObjectURL(photoFile)
        : initialPhotoUrl ?? null,
    [initialPhotoUrl, photoFile],
  )
  const [fileError, setFileError] = useState<string | null>(null)

  useEffect(() => {
    const url = previewUrl
    return () => {
      if (url && photoFile) {
        URL.revokeObjectURL(url)
      }
    }
  }, [previewUrl, photoFile])

  function handleFileChange(file: File | null) {
    if (file && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFileError('JPEG, PNG 또는 WebP 사진만 선택할 수 있어요.')
      return
    }

    if (!file) return
    setFileError(null)
    onChange(file)
  }

  return (
    <section aria-labelledby="photo-title">
      <div className="flex items-center justify-between">
        <h2 id="photo-title" className="font-serif text-lg text-[#51483F]">
          추억 담긴 사진 한 장
        </h2>
        {previewUrl && !disabled ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              onChange(null)
              if (inputRef.current) {
                inputRef.current.value = ''
              }
            }}
            className="text-xs text-[#A67C70]"
          >
            삭제
          </button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        onChange={(event) =>
          handleFileChange(event.target.files?.[0] ?? null)
        }
        className="sr-only"
      />

      <AnimatePresence mode="wait">
        {previewUrl ? (
          <motion.div
            key={previewUrl}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="mt-4 rotate-[-1deg] overflow-hidden border border-[#D7C8B6] bg-[#FFF9ED] p-2 shadow-[0_10px_28px_rgba(81,72,63,0.14)]"
          >
            <img
              src={previewUrl}
              alt="선택한 편지 사진 미리보기"
              className="aspect-[4/3] w-full object-cover"
            />
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="block w-full py-3 text-xs text-[#938579]"
            >
              {disabled ? '사진' : '사진 교체'}
            </button>
          </motion.div>
        ) : (
          <motion.button
            key="empty"
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-4 flex aspect-[4/3] w-full items-center justify-center border border-dashed border-[#CDBCA8] bg-[#FFFCF6]/70 text-sm text-[#938579]"
          >
            사진 선택
          </motion.button>
        )}
      </AnimatePresence>
      {fileError ? (
        <p role="alert" className="mt-2 text-xs text-[#A67C70]">
          {fileError}
        </p>
      ) : null}
    </section>
  )
}

import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'

import { LetterPhotoPicker } from '../components/LetterPhotoPicker'
import { YouTubePreview } from '../components/YouTubePreview'
import type {
  LetterDraftPayload,
  LetterWriteCallbacks,
  LetterRecord,
} from '../types/letter'

export interface LetterWriteScreenProps
  extends LetterWriteCallbacks {
  receiverName: string
  receiverSlotId: string
  initialDraft?: LetterRecord
  initialPhotoUrl?: string | null
}

function extractYouTubeId(value: string) {
  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed
  }

  try {
    const url = new URL(trimmed)
    if (url.hostname === 'youtu.be') {
      return url.pathname.slice(1).split('/')[0] || null
    }

    if (
      url.hostname.endsWith('youtube.com')
      || url.hostname.endsWith('youtube-nocookie.com')
    ) {
      if (url.pathname.startsWith('/shorts/')) {
        return url.pathname.split('/')[2] ?? null
      }

      if (url.pathname.startsWith('/embed/')) {
        return url.pathname.split('/')[2] ?? null
      }

      return url.searchParams.get('v')
    }
  } catch {
    return null
  }

  return null
}

export function LetterWriteScreen({
  receiverName,
  receiverSlotId,
  initialDraft,
  initialPhotoUrl,
  onSaveDraft,
  onSeal,
  onBack,
}: LetterWriteScreenProps) {
  const [content, setContent] = useState(initialDraft?.content ?? '')
  const [letterId] = useState(initialDraft?.id ?? crypto.randomUUID())
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoRemoved, setPhotoRemoved] = useState(false)
  const [youtubeLink, setYoutubeLink] = useState(initialDraft?.youtubeId ?? '')
  const [submittingAction, setSubmittingAction] = useState<
    'draft' | 'seal' | 'back' | null
  >(null)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [showSealConfirm, setShowSealConfirm] = useState(false)
  const locked = Boolean(initialDraft?.isSealed)
  const disabled = locked || submittingAction !== null
  const queue = useRef(Promise.resolve())
  const timer = useRef<number | undefined>(undefined)
  const actionActive = useRef(false)
  const latestRequest = useRef(0)
  const [dirty, setDirty] = useState(false)
  const edit = () => {
    setDirty(true)
    latestRequest.current += 1
    setSuccessMessage(null)
    setError(null)
  }
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const youtubeId = useMemo(
    () => extractYouTubeId(youtubeLink),
    [youtubeLink],
  )

  const payload = useMemo<LetterDraftPayload>(
    () => ({
      id: letterId,
      receiverSlotId,
      content,
      photoFile,
      photoRemoved,
      youtubeId,
    }),
    [content, letterId, photoFile, photoRemoved, receiverSlotId, youtubeId],
  )

  const invalidLink = Boolean(youtubeLink.trim() && !youtubeId)

  useEffect(() => {
    if (!dirty || disabled || invalidLink || showSealConfirm) {
      return
    }

    const revision = latestRequest.current
    timer.current = window.setTimeout(() => {
      if (actionActive.current || latestRequest.current !== revision) {
        return
      }

      setSuccessMessage('저장 중…')
      const write = queue.current.then(() => onSaveDraft(payload))
      queue.current = write.catch(() => undefined)
      void write.then(
        () => {
          if (latestRequest.current !== revision) {
            return
          }
          setDirty(false)
          setError(null)
          setSuccessMessage('자동 저장했어요.')
        },
        () => {
          if (latestRequest.current !== revision) {
            return
          }
          setSuccessMessage(null)
          setError('자동 저장에 실패했어요. 임시 저장으로 다시 시도해 주세요.')
        },
      )
    }, 1000)

    return () => window.clearTimeout(timer.current)
  }, [
    dirty,
    disabled,
    invalidLink,
    showSealConfirm,
    onSaveDraft,
    payload,
    youtubeLink,
  ])

  useEffect(() => {
    if (!dirty || locked) {
      return
    }

    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, locked])

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) {
      return
    }

    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 420)}px`
  }, [content])

  async function submit(action: 'draft' | 'seal' | 'back') {
    if (actionActive.current) {
      return
    }

    if (locked || (action === 'back' && !dirty)) {
      onBack()
      return
    }

    if (invalidLink) {
      setError('음악 링크를 수정하거나 비운 후 다시 시도해 주세요.')
      return
    }

    window.clearTimeout(timer.current)
    latestRequest.current += 1
    actionActive.current = true
    setSubmittingAction(action)
    setError(null)
    setSuccessMessage(null)

    try {
      await queue.current

      if (action === 'seal') {
        await onSeal(payload)
        setDirty(false)
        setSuccessMessage('편지를 봉인했어요.')
        window.setTimeout(onBack, 850)
        return
      }

      await onSaveDraft(payload)
      setDirty(false)
      setSuccessMessage('임시 저장했어요.')
      if (action === 'back') {
        onBack()
      }
    } catch {
      setError('아직 저장하지 못했어요. 입력한 내용은 그대로 남아 있어요.')
    } finally {
      actionActive.current = false
      setSubmittingAction(null)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
  }

  return (
    <main className="min-h-dvh overflow-y-auto bg-[#F8F4EC] px-5 pb-28 pt-6">
      <header className="mx-auto flex max-w-sm items-center justify-between">
        <button
          type="button"
          onClick={() => void submit('back')}
          disabled={submittingAction !== null}
          className="text-sm text-[#938579]"
        >
          뒤로가기
        </button>
        <p className="text-xs tracking-[0.16em] text-[#938579]">LETTER</p>
      </header>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto mt-7 max-w-sm"
      >
        <h1 className="font-serif text-3xl text-[#51483F]">
          To. {receiverName}
        </h1>

        <form onSubmit={handleSubmit} className="mt-8 space-y-9">
          <LetterPhotoPicker
            photoFile={photoFile}
            initialPhotoUrl={photoRemoved ? null : initialPhotoUrl}
            onChange={(file) => {
              edit()
              setPhotoFile(file)
              setPhotoRemoved(file === null)
            }}
            disabled={disabled}
          />

          <section aria-labelledby="letter-content-title">
            <h2
              id="letter-content-title"
              className="font-serif text-lg text-[#51483F]"
            >
              마음 한 통
            </h2>
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(event) => {
                edit()
                setContent(event.target.value)
              }}
              disabled={disabled}
              placeholder="전하지 못했던 마음을 적어 주세요."
              rows={8}
              className="mt-4 w-full resize-none overflow-y-auto border border-[#D7C8B6] bg-[#FFFCF6]/90 px-4 py-4 leading-8 text-[#51483F] outline-none placeholder:text-[#B8ADA2] focus:border-[#A67C70]"
            />
            <p className="mt-2 text-right text-xs text-[#938579]">
              {content.length}자
            </p>
          </section>

          <section aria-labelledby="music-link-title">
            <h2
              id="music-link-title"
              className="font-serif text-lg text-[#51483F]"
            >
              함께 듣고 싶은 노래
            </h2>
            <input
              type="url"
              value={youtubeLink}
              onChange={(event) => {
                edit()
                setYoutubeLink(event.target.value)
              }}
              disabled={disabled}
              placeholder="YouTube 링크 또는 영상 ID"
              className="mt-4 w-full border-0 border-b border-[#D7C8B6] bg-transparent px-1 py-3 text-sm text-[#51483F] outline-none placeholder:text-[#B8ADA2] focus:border-[#A67C70]"
            />
            {youtubeLink.trim() && !youtubeId ? (
              <p className="mt-2 text-xs text-[#A67C70]">
                YouTube 링크 또는 영상 ID를 확인해 주세요.
              </p>
            ) : null}
            <YouTubePreview youtubeId={youtubeId} />
          </section>

          <p role="alert" className="min-h-6 text-sm text-[#A67C70]">
            {error}
          </p>
          {successMessage ? (
            <p role="status" className="text-sm text-[#A6AE95]">
              {successMessage}
            </p>
          ) : null}
        </form>
      </motion.section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#D7C8B6] bg-[#F8F4EC]/95 px-5 py-4 backdrop-blur-sm">
        {locked ? (
          <p className="text-center text-sm text-[#80534b]">
            봉인한 편지는 읽기만 가능해요.
          </p>
        ) : (
        <div className="mx-auto grid max-w-sm grid-cols-2 gap-3">
          <button
            type="button"
            disabled={disabled}
            onClick={() => void submit('draft')}
            className="border border-[#B49D84] px-3 py-3 text-sm text-[#938579] disabled:opacity-50"
          >
            {submittingAction === 'draft' ? '저장 중...' : '임시 저장'}
          </button>
          <button
            type="button"
            disabled={
              disabled || invalidLink || content.trim().length === 0
            }
            onClick={() => setShowSealConfirm(true)}
            className="bg-[#A67C70] px-3 py-3 text-sm text-[#FFFCF6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submittingAction === 'seal' ? '봉인 중...' : '봉인하기'}
          </button>
        </div>
        )}
      </div>

      {showSealConfirm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#51483F]/35 px-6">
          <motion.section
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="w-full max-w-sm bg-[#FFFCF6] px-7 py-8 text-center shadow-xl"
          >
            <h2 className="font-serif text-xl text-[#51483F]">
              이 마음을 봉인할까요?
            </h2>
            <p className="mt-4 leading-7 text-[#938579]">
              봉인하면 글과 사진, 노래를 수정하거나 삭제할 수 없어요.
            </p>
            <div className="mt-8 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShowSealConfirm(false)}
                className="border border-[#B49D84] px-3 py-3 text-sm text-[#938579]"
              >
                조금 더 쓸래
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSealConfirm(false)
                  void submit('seal')
                }}
                className="bg-[#A67C70] px-3 py-3 text-sm text-[#FFFCF6]"
              >
                봉인하기
              </button>
            </div>
          </motion.section>
        </div>
      ) : null}
    </main>
  )
}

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
  onUnseal,
  onBack,
}: LetterWriteScreenProps) {
  const [content, setContent] = useState(initialDraft?.content ?? '')
  const [letterId] = useState(initialDraft?.id ?? crypto.randomUUID())
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoRemoved, setPhotoRemoved] = useState(false)
  const [youtubeLink, setYoutubeLink] = useState(initialDraft?.youtubeId ?? '')
  const [submittingAction, setSubmittingAction] = useState<
    'draft' | 'seal' | 'unseal' | null
  >(null)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [showSealConfirm, setShowSealConfirm] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const isFirstRender = useRef(true)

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

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }

    const timer = window.setTimeout(() => {
      void onSaveDraft(payload).catch(() => {
        setError('자동 저장하지 못했어요. 입력한 내용은 유지돼요.')
      })
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [onSaveDraft, payload])

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) {
      return
    }

    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 420)}px`
  }, [content])

  async function submit(action: 'draft' | 'seal' | 'unseal') {
    if (submittingAction) {
      return
    }

    setSubmittingAction(action)
    setError(null)
    setSuccessMessage(null)

    try {
      if (action === 'draft') {
        await onSaveDraft(payload)
        setSuccessMessage('임시 저장했어요.')
      } else if (action === 'seal') {
        await onSeal(payload)
        setSuccessMessage('편지를 봉인했어요.')
        window.setTimeout(onBack, 850)
      } else if (onUnseal) {
        await onUnseal(payload)
        setSuccessMessage('봉인을 해제했어요.')
      }
    } catch {
      setError('아직 저장하지 못했어요. 입력한 내용은 그대로 남아 있어요.')
    } finally {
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
          onClick={onBack}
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
              setPhotoFile(file)
              setPhotoRemoved(file === null)
            }}
            disabled={submittingAction !== null}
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
              onChange={(event) => setContent(event.target.value)}
              disabled={submittingAction !== null}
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
              onChange={(event) => setYoutubeLink(event.target.value)}
              disabled={submittingAction !== null}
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
        <div className="mx-auto grid max-w-sm grid-cols-2 gap-3">
          <button
            type="button"
            disabled={submittingAction !== null}
            onClick={() => void submit('draft')}
            className="border border-[#B49D84] px-3 py-3 text-sm text-[#938579] disabled:opacity-50"
          >
            {submittingAction === 'draft' ? '저장 중...' : '임시 저장'}
          </button>
          <button
            type="button"
            disabled={
              submittingAction !== null || content.trim().length === 0
            }
            onClick={() => setShowSealConfirm(true)}
            className="bg-[#A67C70] px-3 py-3 text-sm text-[#FFFCF6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submittingAction === 'seal' ? '봉인 중...' : '봉인하기'}
          </button>
          {initialDraft?.isSealed && onUnseal ? (
            <button
              type="button"
              disabled={submittingAction !== null}
              onClick={() => void submit('unseal')}
              className="col-span-2 border border-[#B49D84] px-3 py-3 text-sm text-[#938579]"
            >
              봉인 해제
            </button>
          ) : null}
        </div>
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
              배송 전까지는 다시 수정할 수 있어요.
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

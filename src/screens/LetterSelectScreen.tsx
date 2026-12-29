import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { Envelope, type EnvelopeStatus } from '../components/Envelope'
import { useAuth } from '../hooks/useAuth'
import { createLetterService } from '../services/letters'
import type { LetterDraftPayload, LetterRecord } from '../types/letter'
import { LetterWriteScreen } from './LetterWriteScreen'

interface LetterSelectScreenProps {
  onReplayIntro(): void
}

export function LetterSelectScreen({
  onReplayIntro,
}: LetterSelectScreenProps) {
  const { users, selectedProfileId } = useAuth()
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [drafts, setDrafts] = useState<LetterRecord[]>([])
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading')
  const letterService = useMemo(() => createLetterService(), [])

  const receivers = useMemo(
    () =>
      users
        .filter((user) => user.id !== selectedProfileId)
        .slice(0, 4),
    [selectedProfileId, users],
  )

  useEffect(() => {
    let active = true
    void letterService.listDrafts().then((records) => {
      if (active) {
        setDrafts(records)
        setLoadState('ready')
      }
    }).catch(() => {
      if (active) {
        setLoadState('error')
      }
    })

    return () => {
      active = false
    }
  }, [letterService])

  const getStatus = useCallback(
    (receiverSlotId: string): EnvelopeStatus => {
      const draft = drafts.find(
        (record) => record.receiverSlotId === receiverSlotId,
      )
      if (!draft) {
        return 'unwritten'
      }

      return draft.isSealed ? 'sealed' : 'draft'
    },
    [drafts],
  )

  const completedDraftCount = drafts.filter(
    (draft) => draft.isSealed,
  ).length

  const allSealed = completedDraftCount === 4 && selectedIndex === null

  const selectedReceiver = selectedIndex === null
    ? null
    : receivers[selectedIndex]
  const selectedDraft = selectedReceiver
    ? drafts.find(
        (draft) =>
          draft.receiverSlotId
          === (selectedReceiver.slotId ?? selectedReceiver.id),
      )
    : undefined

  useEffect(() => {
    let active = true

    if (selectedDraft?.photoPath) {
      void letterService
        .getPhotoUrl(selectedDraft.photoPath)
        .then((url) => {
          if (active) {
            setPhotoUrl(url)
          }
        })
        .catch(() => {
          if (active) {
            setPhotoUrl(null)
          }
        })
    }

    return () => {
      active = false
    }
  }, [letterService, selectedDraft?.photoPath])

  const saveDraft = useCallback(
    async (payload: LetterDraftPayload) => {
      const saved = await letterService.save({
        ...payload,
        isSealed: false,
      })
      setDrafts((current) => [
        ...current.filter((draft) => draft.id !== saved.id),
        saved,
      ])
    },
    [letterService],
  )

  const sealLetter = useCallback(
    async (payload: LetterDraftPayload) => {
      const saved = await letterService.save({
        ...payload,
        isSealed: true,
      })
      setDrafts((current) => [
        ...current.filter((draft) => draft.id !== saved.id),
        saved,
      ])
    },
    [letterService],
  )

  if (loadState !== 'ready') {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#F8F4EC]">
        {loadState === 'loading'
          ? '편지를 불러오는 중…'
          : (
              <button type="button" onClick={() => window.location.reload()}>
                편지를 불러오지 못했어요. 다시 시도하기
              </button>
            )}
      </main>
    )
  }

  return (
    <main className={selectedReceiver ? 'relative min-h-dvh bg-[#F8F4EC]' : 'relative min-h-dvh overflow-hidden bg-[#F8F4EC] px-5 py-10'}>
      {!selectedReceiver && <button
        type="button"
        onClick={onReplayIntro}
        className="absolute left-5 top-5 text-xs text-[#938579]"
      >
        인트로 다시 보기
      </button>}

      <AnimatePresence>
        {allSealed ? (
          <motion.section
            key="waiting"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto flex min-h-[70dvh] max-w-sm items-center justify-center text-center"
          >
            <div>
              <h1 className="font-serif text-3xl leading-relaxed text-[#51483F]">
                네 마음을 소중히 보관할게.
              </h1>
              <p className="mt-7 leading-8 text-[#938579]">
                2026년의 마지막 날,
                <br />
                너에게도 네 편의 지령이 도착할 거야.
              </p>
              <Countdown letterService={letterService} />
              <div className="mt-8 space-y-3">
                {drafts.filter((draft) => draft.isSealed).map((draft) => (
                  <button
                    key={draft.id}
                    type="button"
                    onClick={() => {
                      const receiverIndex = receivers.findIndex(
                        (receiver) =>
                          (receiver.slotId ?? receiver.id)
                          === draft.receiverSlotId,
                      )
                      if (receiverIndex >= 0) {
                        setSelectedIndex(receiverIndex)
                        setPhotoUrl(null)
                      }
                    }}
                    className="block w-full border-b border-[#D7C8B6] py-3 text-sm text-[#938579]"
                  >
                    {receivers.find(
                      (receiver) =>
                        (receiver.slotId ?? receiver.id)
                        === draft.receiverSlotId,
                    )?.name}
                    에게 쓴 편지 다시 보기
                  </button>
                ))}
              </div>
            </div>
          </motion.section>
        ) : selectedIndex === null ? (
          <motion.section
            key="selection"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mx-auto max-w-sm pt-8"
          >
            <header className="text-center">
              <p className="text-xs tracking-[0.18em] text-[#938579]">
                A LETTER FOR YOU
              </p>
              <h1 className="break-keep [overflow-wrap:anywhere] mt-4 font-serif text-2xl text-[#51483F]">
                생존자를 선택해 주세요
              </h1>
            </header>

            <div className="mt-6 grid grid-cols-2 gap-x-2 gap-y-3">
              {receivers.map((receiver, index) => (
                <Envelope
                  key={receiver.id}
                  name={receiver.name}
                  flowerName={receiver.flowerName}
                  themeColor={receiver.themeColor}
                  status={getStatus(receiver.slotId ?? receiver.id)}
                  index={index}
                  onSelect={() => {
                    setPhotoUrl(null)
                    setSelectedIndex(index)
                  }}
                />
              ))}
            </div>

            <p className="mt-4 text-center font-serif text-sm text-[#938579]">
              {completedDraftCount} / 4 통의 마음을 담았어요.
            </p>
          </motion.section>
        ) : selectedReceiver ? (
          <motion.section
            key="temporary-write"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex min-h-[calc(100dvh-5rem)] items-center justify-center"
          >
            <LetterWriteScreen
              receiverName={selectedReceiver.name}
              receiverSlotId={selectedReceiver.slotId ?? selectedReceiver.id}
              initialDraft={selectedDraft}
              initialPhotoUrl={photoUrl}
              onSaveDraft={saveDraft}
              onSeal={sealLetter}
              onBack={() => setSelectedIndex(null)}
            />
          </motion.section>
        ) : null}
      </AnimatePresence>
    </main>
  )
}

function Countdown({
  letterService,
}: {
  letterService: ReturnType<typeof createLetterService>
}) {
  const [remaining, setRemaining] = useState('')

  useEffect(() => {
    let active = true
    let targetTime = new Date('2026-12-31T22:00:00+09:00').getTime()

    void letterService.getOpenAt().then((openAt) => {
      if (active) {
        targetTime = new Date(openAt).getTime()
      }
    }).catch(() => undefined)

    const timer = window.setInterval(() => {
      const diff = Math.max(0, targetTime - Date.now())
      const days = Math.floor(diff / 86_400_000)
      const hours = Math.floor((diff % 86_400_000) / 3_600_000)
      const minutes = Math.floor((diff % 3_600_000) / 60_000)
      setRemaining(`${days}일 ${hours}시간 ${minutes}분`)
    }, 1000)

    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [letterService])

  return (
    <p className="mt-8 font-serif text-lg text-[#A67C70]">{remaining}</p>
  )
}

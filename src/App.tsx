import { AuthProvider, useAuth } from './hooks/useAuth'
import { AuthLoadingScreen } from './screens/AuthLoadingScreen'
import { DeliveryIntroScreen } from './screens/DeliveryIntroScreen'
import { EntryScreen } from './screens/EntryScreen'
import { IntroScreen } from './screens/IntroScreen'
import { InviteCodeScreen } from './screens/InviteCodeScreen'
import { LetterSelectScreen } from './screens/LetterSelectScreen'
import { LoginScreen } from './screens/LoginScreen'
import { LetterReadScreen } from './screens/LetterReadScreen'
import { MailboxScreen } from './screens/MailboxScreen'
import { EndingScreen } from './screens/EndingScreen'
import { RegistrationScreen } from './screens/RegistrationScreen'
import { RegistrationSuccessScreen } from './screens/RegistrationSuccessScreen'
import { UserSelectScreen } from './screens/UserSelectScreen'
import { createMailboxService } from './services/mailbox'
import type { IncomingLetter } from './types/mailbox'
import { useEffect, useMemo, useState } from 'react'

function AppContent() {
  const { stage, selectedProfileId } = useAuth()
  const [showIntro, setShowIntro] = useState(true)
  const [eventStatus, setEventStatus] = useState<{
    accountId: string | null
    open: boolean
    checked: boolean
    error: boolean
  }>({
    accountId: null,
    open: false,
    checked: false,
    error: false,
  })
  const [mailboxState, setMailboxState] = useState<{
    accountId: string | null
    status: 'idle' | 'loading' | 'ready' | 'error'
    letters: IncomingLetter[]
  }>({
    accountId: null,
    status: 'idle',
    letters: [],
  })
  const [selectedIncomingLetterState, setSelectedIncomingLetterState] =
    useState<{ accountId: string; letter: IncomingLetter } | null>(null)
  const [selectedPhoto, setSelectedPhoto] = useState<{
    letterId: string
    url: string
  } | null>(null)
  const [failedReads, setFailedReads] = useState<string[]>([])
  const [showEnding, setShowEnding] = useState(false)
  const [showDeliveryIntro, setShowDeliveryIntro] = useState(true)
  const mailboxService = useMemo(() => createMailboxService(), [])

  const eventOpen =
    eventStatus.accountId === selectedProfileId && eventStatus.open
  const eventChecked =
    eventStatus.accountId === selectedProfileId && eventStatus.checked
  const eventError =
    eventStatus.accountId === selectedProfileId && eventStatus.error
  const incomingLetters =
    mailboxState.accountId === selectedProfileId
      ? mailboxState.letters
      : []
  const selectedIncomingLetter =
    selectedIncomingLetterState?.accountId === selectedProfileId
      ? selectedIncomingLetterState.letter
      : null

  useEffect(() => {
    if (stage !== 'authenticated') {
      return
    }

    let active = true
    const checkEvent = async () => {
      try {
        const open = await mailboxService.isEventOpen()
        if (active) {
          setEventStatus({
            accountId: selectedProfileId,
            open,
            checked: true,
            error: false,
          })
        }
      } catch {
        if (active) {
          setEventStatus((previous) =>
            previous.checked && !previous.error
              ? previous
              : {
                  accountId: selectedProfileId,
                  open: false,
                  checked: true,
                  error: true,
                },
          )
        }
      }
    }

    void checkEvent()
    const timer = window.setInterval(() => void checkEvent(), 15_000)
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkEvent()
      }
    }

    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      active = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [mailboxService, selectedProfileId, stage])

  useEffect(() => {
    if (!eventOpen) {
      return
    }

    let active = true
    void mailboxService
      .listIncoming()
      .then((letters) => {
        if (active) {
          setMailboxState({
            accountId: selectedProfileId,
            status: 'ready',
            letters,
          })
        }
      })
      .catch(() => {
        if (active) {
          setMailboxState({
            accountId: selectedProfileId,
            status: 'error',
            letters: [],
          })
        }
      })

    return () => {
      active = false
    }
  }, [eventOpen, mailboxService, selectedProfileId])

  useEffect(() => {
    if (!selectedIncomingLetter?.photoPath) {
      return
    }

    let active = true
    void mailboxService
      .getPhotoUrl(selectedIncomingLetter.photoPath)
      .then((url) => {
        if (active) {
          setSelectedPhoto({
            letterId: selectedIncomingLetter.id,
            url,
          })
        }
      })
      .catch(() => {
        if (active) {
          setSelectedPhoto(null)
        }
      })

    return () => {
      active = false
    }
  }, [mailboxService, selectedIncomingLetter])

  if (stage === 'loading') {
    return <AuthLoadingScreen />
  }

  if (stage === 'select-user') {
    return <UserSelectScreen />
  }

  if (stage === 'login') {
    return <LoginScreen />
  }

  if (stage === 'registration') {
    return <RegistrationScreen />
  }

  if (stage === 'registration-code') {
    return <InviteCodeScreen />
  }

  if (stage === 'registration-success') {
    return <RegistrationSuccessScreen />
  }

  if (stage === 'authenticated') {
    if (!eventChecked) {
      return <AuthLoadingScreen />
    }

    if (eventError) {
      return (
        <main className="grid min-h-dvh place-items-center bg-[#F8F4EC] px-6 text-center">
          <div>
            <p className="font-serif text-lg text-[#51483F]">
              개봉 상태를 확인하지 못했어요.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 text-sm text-[#A67C70]"
            >
              다시 확인하기
            </button>
          </div>
        </main>
      )
    }

    if (eventOpen) {
      if (mailboxState.accountId !== selectedProfileId
        || mailboxState.status === 'idle'
        || mailboxState.status === 'loading') {
        return <AuthLoadingScreen />
      }

      if (mailboxState.accountId === selectedProfileId
        && mailboxState.status === 'error') {
        return (
          <main className="grid min-h-dvh place-items-center bg-[#F8F4EC] px-6 text-center">
            <div>
              <p className="font-serif text-lg text-[#51483F]">
                편지함을 불러오지 못했어요.
              </p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-6 text-sm text-[#A67C70]"
              >
                다시 시도하기
              </button>
            </div>
          </main>
        )
      }

      if (showEnding) {
        return <EndingScreen onBack={() => setShowEnding(false)} />
      }

      if (selectedIncomingLetter) {
        return (
          <LetterReadScreen
            letter={selectedIncomingLetter}
            photoUrl={
              selectedPhoto?.letterId === selectedIncomingLetter.id
                ? selectedPhoto.url
                : null
            }
            onBack={() => setSelectedIncomingLetterState(null)}
          />
        )
      }

      if (showDeliveryIntro) {
        return (
          <DeliveryIntroScreen
            letterCount={incomingLetters.length}
            onContinue={() => setShowDeliveryIntro(false)}
          />
        )
      }

      return (
        <>
          {failedReads.length > 0 ? (
            <p
              role="alert"
              className="bg-[#F8F4EC] px-6 pt-6 text-center text-sm text-[#80534B]"
            >
              읽음 표시를 저장하지 못했어요. 안 읽은 편지를 다시 열어 주세요.
            </p>
          ) : null}
          <MailboxScreen
            letters={incomingLetters}
            onOpen={(letter) => {
            setSelectedIncomingLetterState({
              accountId: selectedProfileId ?? '',
              letter,
            })
            const recordReadWithRetry = async (attempt: number) => {
              try {
                await mailboxService.recordRead(letter.id)
                setFailedReads((ids) =>
                  ids.filter((id) => id !== letter.id),
                )
                setMailboxState((current) => ({
                  ...current,
                  letters: current.letters.map((item) =>
                    item.id === letter.id ? { ...item, isRead: true } : item,
                  ),
                }))
              } catch {
                if (attempt === 3) {
                  setFailedReads((ids) =>
                    [...new Set([...ids, letter.id])],
                  )
                } else {
                  window.setTimeout(
                    () => void recordReadWithRetry(attempt + 1),
                    500 * attempt,
                  )
                }
              }
            }

              if (!letter.isRead) {
                void recordReadWithRetry(1)
              }
            }}
            onEnding={() => setShowEnding(true)}
          />
        </>
      )
    }

    if (showIntro) {
      return (
        <IntroScreen
          onComplete={() => setShowIntro(false)}
        />
      )
    }

    return (
      <LetterSelectScreen
        onReplayIntro={() => setShowIntro(true)}
      />
    )
  }

  return <EntryScreen />
}

function AccountContent() {
  const { selectedProfileId, stage } = useAuth()
  return (
    <AppContent
      key={stage === 'authenticated' ? selectedProfileId : 'entry'}
    />
  )
}

function App() {
  return (
    <AuthProvider>
      <AccountContent />
    </AuthProvider>
  )
}

export default App

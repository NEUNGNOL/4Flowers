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
  const { stage } = useAuth()
  const [showIntro, setShowIntro] = useState(true)
  const [eventOpen, setEventOpen] = useState(false)
  const [eventChecked, setEventChecked] = useState(false)
  const [incomingLetters, setIncomingLetters] = useState<IncomingLetter[]>([])
  const [selectedIncomingLetter, setSelectedIncomingLetter] =
    useState<IncomingLetter | null>(null)
  const [selectedPhotoUrl, setSelectedPhotoUrl] = useState<string | null>(null)
  const [showEnding, setShowEnding] = useState(false)
  const [showDeliveryIntro, setShowDeliveryIntro] = useState(true)
  const mailboxService = useMemo(() => createMailboxService(), [])

  useEffect(() => {
    if (stage !== 'authenticated') {
      return
    }

    let active = true
    const checkEvent = async () => {
      try {
        const open = await mailboxService.isEventOpen()
        if (active) {
          setEventOpen(open)
        }
      } finally {
        if (active) {
          setEventChecked(true)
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
  }, [mailboxService, stage])

  useEffect(() => {
    if (!eventOpen) {
      return
    }

    let active = true
    void mailboxService.listIncoming().then((letters) => {
      if (active) {
        setIncomingLetters(letters)
      }
    })

    return () => {
      active = false
    }
  }, [eventOpen, mailboxService])

  useEffect(() => {
    if (!selectedIncomingLetter?.photoPath) {
      return
    }

    let active = true
    void mailboxService
      .getPhotoUrl(selectedIncomingLetter.photoPath)
      .then((url) => {
        if (active) {
          setSelectedPhotoUrl(url)
        }
      })
      .catch(() => {
        if (active) {
          setSelectedPhotoUrl(null)
        }
      })

    return () => {
      active = false
    }
  }, [mailboxService, selectedIncomingLetter?.photoPath])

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

    if (eventOpen) {
      if (showEnding) {
        return <EndingScreen onBack={() => setShowEnding(false)} />
      }

      if (selectedIncomingLetter) {
        return (
          <LetterReadScreen
            letter={selectedIncomingLetter}
            photoUrl={selectedPhotoUrl}
            onBack={() => setSelectedIncomingLetter(null)}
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
        <MailboxScreen
          letters={incomingLetters}
          onOpen={(letter) => {
            setSelectedIncomingLetter(letter)
            const recordReadWithRetry = async (attempt: number) => {
              try {
                await mailboxService.recordRead(letter.id)
                setIncomingLetters((current) =>
                  current.map((item) =>
                    item.id === letter.id ? { ...item, isRead: true } : item,
                  ),
                )
              } catch {
                if (attempt < 3) {
                  window.setTimeout(
                    () => void recordReadWithRetry(attempt + 1),
                    500 * attempt,
                  )
                }
              }
            }

            void recordReadWithRetry(1)
          }}
          onEnding={() => setShowEnding(true)}
        />
      )
    }

    if (showIntro) {
      return (
        <IntroScreen
          onComplete={() => setShowIntro(false)}
          onReplay={() => setShowIntro(true)}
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

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App

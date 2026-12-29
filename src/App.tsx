import { AuthProvider, useAuth } from './hooks/useAuth'
import { AuthLoadingScreen } from './screens/AuthLoadingScreen'
import { EntryScreen } from './screens/EntryScreen'
import { IntroScreen } from './screens/IntroScreen'
import { InviteCodeScreen } from './screens/InviteCodeScreen'
import { LetterSelectScreen } from './screens/LetterSelectScreen'
import { LoginScreen } from './screens/LoginScreen'
import { RegistrationScreen } from './screens/RegistrationScreen'
import { RegistrationSuccessScreen } from './screens/RegistrationSuccessScreen'
import { UserSelectScreen } from './screens/UserSelectScreen'
import { useState } from 'react'

function AppContent() {
  const { stage } = useAuth()
  const [showIntro, setShowIntro] = useState(true)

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

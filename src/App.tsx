import { useEffect, useRef, useState } from 'react'
import { useAppDispatch, useAppSelector } from './app/hooks'
import { AuthChoiceScreen } from './components/AuthChoiceScreen'
import { ChangePasswordModal } from './components/ChangePasswordModal'
import { ChatSidebar } from './components/ChatSidebar'
import { ConversationView } from './components/ConversationView'
import { LoginForm } from './components/LoginForm'
import { RegistrationForm } from './components/RegistrationForm'
import {
  changePassword,
  clearRegistration,
  loginUser,
  logoutUser,
  registerUser,
} from './features/auth/authSlice'
import {
  selectHasRegisteredUser,
  selectIsAuthenticated,
  selectRegisteredUser,
} from './features/auth/selectors'
import {
  selectActiveChat,
  selectActiveChatId,
  selectFilteredChats,
  selectSearchQuery,
} from './features/messenger/selectors'
import {
  receiveMessage,
  sendMessage,
  setActiveChat,
  setSearchQuery,
} from './features/messenger/messengerSlice'
import './App.scss'

type AuthStep = 'choice' | 'register' | 'login'

const fallbackReplies = [
  'Принято, беру в работу и отпишусь через пару минут.',
  'Отличная мысль. Давайте проверим это вместе.',
  'Сделаю. Если что-то изменится, сразу напишу.',
  'Выглядит хорошо. Могу подготовить короткий апдейт.',
]

const buildAutoReply = (text: string): string => {
  const normalized = text.toLowerCase()

  if (normalized.includes('?')) {
    return 'Да, хороший вопрос. Я проверяю и вернусь с деталями.'
  }

  if (normalized.includes('срок') || normalized.includes('дедлайн')) {
    return 'Предлагаю зафиксировать дедлайн на сегодня до 18:00 и пройтись по чеклисту.'
  }

  if (normalized.includes('баг') || normalized.includes('ошиб')) {
    return 'Принял баг. Сейчас воспроизведу и добавлю шаги фикса в задачу.'
  }

  const index = Math.floor(Math.random() * fallbackReplies.length)
  return fallbackReplies[index]
}

function App() {
  const dispatch = useAppDispatch()
  const registeredUser = useAppSelector(selectRegisteredUser)
  const hasRegisteredUser = useAppSelector(selectHasRegisteredUser)
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const activeChat = useAppSelector(selectActiveChat)
  const activeChatId = useAppSelector(selectActiveChatId)
  const chats = useAppSelector(selectFilteredChats)
  const searchQuery = useAppSelector(selectSearchQuery)
  const [authStep, setAuthStep] = useState<AuthStep>('choice')
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)
  const replyTimers = useRef<number[]>([])

  useEffect(
    () => () => {
      replyTimers.current.forEach((timerId) => window.clearTimeout(timerId))
    },
    [],
  )

  const stopPendingReplies = () => {
    replyTimers.current.forEach((timerId) => window.clearTimeout(timerId))
    replyTimers.current = []
  }

  if (!isAuthenticated) {
    if (authStep === 'register') {
      return (
        <RegistrationForm
          onRegister={(data) => {
            dispatch(registerUser(data))
            setAuthStep('choice')
          }}
          onBack={() => setAuthStep('choice')}
          onGoToLogin={() => setAuthStep('login')}
        />
      )
    }

    if (authStep === 'login') {
      return (
        <LoginForm
          hasRegisteredUser={hasRegisteredUser}
          onBack={() => setAuthStep('choice')}
          onGoToRegistration={() => setAuthStep('register')}
          onLogin={(data) => {
            if (!registeredUser) {
              return 'Аккаунт не найден. Сначала зарегистрируйся.'
            }

            if (!registeredUser.password) {
              return 'Профиль старого формата. Удали профиль и зарегистрируйся заново.'
            }

            const hasEmailMatch = registeredUser.email.toLowerCase() === data.email.toLowerCase()
            const hasPasswordMatch = registeredUser.password === data.password

            if (!hasEmailMatch || !hasPasswordMatch) {
              return 'Неверный email или пароль.'
            }

            dispatch(loginUser())
            return null
          }}
        />
      )
    }

    return (
      <AuthChoiceScreen
        onSelectRegister={() => setAuthStep('register')}
        onSelectLogin={() => setAuthStep('login')}
      />
    )
  }

  const handleSendMessage = (chatId: string, text: string) => {
    dispatch(sendMessage({ chatId, text }))

    const timerId = window.setTimeout(() => {
      dispatch(
        receiveMessage({
          chatId,
          text: buildAutoReply(text),
        }),
      )

      replyTimers.current = replyTimers.current.filter((id) => id !== timerId)
    }, 900 + Math.round(Math.random() * 1200))

    replyTimers.current.push(timerId)
  }

  if (!registeredUser) {
    return null
  }

  return (
    <>
      <div className="app-shell">
        <ChatSidebar
          chats={chats}
          user={registeredUser}
          activeChatId={activeChatId}
          searchQuery={searchQuery}
          onSearchChange={(query) => dispatch(setSearchQuery(query))}
          onSelectChat={(chatId) => dispatch(setActiveChat(chatId))}
          onOpenPasswordChange={() => setIsPasswordModalOpen(true)}
          onLogout={() => {
            stopPendingReplies()
            setIsPasswordModalOpen(false)
            dispatch(logoutUser())
            setAuthStep('choice')
          }}
          onResetRegistration={() => {
            stopPendingReplies()
            setIsPasswordModalOpen(false)
            dispatch(clearRegistration())
            setAuthStep('choice')
          }}
        />

        <ConversationView chat={activeChat} onSendMessage={handleSendMessage} />
      </div>

      {isPasswordModalOpen && (
        <ChangePasswordModal
          onClose={() => setIsPasswordModalOpen(false)}
          onChangePassword={(data) => {
            if (data.currentPassword.length === 0 && registeredUser.password.length > 0) {
              return 'Введи текущий пароль.'
            }

            if (data.newPassword.length < 6) {
              return 'Новый пароль должен быть минимум 6 символов.'
            }

            if (data.newPassword !== data.confirmNewPassword) {
              return 'Новый пароль и повтор не совпадают.'
            }

            if (
              registeredUser.password.length > 0 &&
              data.currentPassword !== registeredUser.password
            ) {
              return 'Текущий пароль введен неверно.'
            }

            if (data.newPassword === registeredUser.password) {
              return 'Новый пароль должен отличаться от текущего.'
            }

            dispatch(changePassword({ newPassword: data.newPassword }))
            return null
          }}
        />
      )}
    </>
  )
}

export default App

import { type FormEvent, useState } from 'react'

interface RegistrationData {
  fullName: string
  nickname: string
  email: string
  password: string
}

interface RegistrationFormProps {
  onRegister: (data: RegistrationData) => void
  onBack: () => void
  onGoToLogin: () => void
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const RegistrationForm = ({ onRegister, onBack, onGoToLogin }: RegistrationFormProps) => {
  const [fullName, setFullName] = useState('')
  const [nickname, setNickname] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedName = fullName.trim()
    const trimmedNickname = nickname.trim()
    const trimmedEmail = email.trim().toLowerCase()

    if (trimmedName.length < 2) {
      setError('Укажи имя минимум из 2 символов.')
      return
    }

    if (trimmedNickname.length < 2) {
      setError('Ник должен быть минимум 2 символа.')
      return
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Проверь формат email.')
      return
    }

    if (password.length < 6) {
      setError('Пароль должен быть минимум 6 символов.')
      return
    }

    setError('')
    onRegister({
      fullName: trimmedName,
      nickname: trimmedNickname,
      email: trimmedEmail,
      password,
    })
  }

  return (
    <section className="registration">
      <div className="registration__card">
        <p className="registration__kicker">Pulse Chat</p>
        <h1>Регистрация</h1>
        <p className="registration__subtitle">
          Заполни данные один раз. Они сохранятся и останутся после перезагрузки страницы.
        </p>

        <form className="registration__form" onSubmit={handleSubmit}>
          <label htmlFor="register-fullname">
            Имя
            <input
              id="register-fullname"
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Например, Иван Петров"
              autoComplete="name"
            />
          </label>

          <label htmlFor="register-nickname">
            Ник
            <input
              id="register-nickname"
              type="text"
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              placeholder="Например, ivan_dev"
              autoComplete="nickname"
            />
          </label>

          <label htmlFor="register-email">
            Email
            <input
              id="register-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </label>

          <label htmlFor="register-password">
            Пароль
            <input
              id="register-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Минимум 6 символов"
              autoComplete="new-password"
            />
          </label>

          {error && <p className="registration__error">{error}</p>}

          <button type="submit">Создать профиль</button>
        </form>

        <div className="auth-nav">
          <button type="button" className="auth-nav__link" onClick={onBack}>
            Назад
          </button>
          <button type="button" className="auth-nav__link" onClick={onGoToLogin}>
            Уже есть аккаунт? Войти
          </button>
        </div>
      </div>
    </section>
  )
}

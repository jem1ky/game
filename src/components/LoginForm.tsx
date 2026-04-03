import { type FormEvent, useState } from 'react'

interface LoginData {
  email: string
  password: string
}

interface LoginFormProps {
  hasRegisteredUser: boolean
  onBack: () => void
  onGoToRegistration: () => void
  onLogin: (data: LoginData) => string | null
}

export const LoginForm = ({
  hasRegisteredUser,
  onBack,
  onGoToRegistration,
  onLogin,
}: LoginFormProps) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedEmail = email.trim().toLowerCase()

    if (trimmedEmail.length === 0 || password.length === 0) {
      setError('Заполни email и пароль.')
      return
    }

    const loginError = onLogin({
      email: trimmedEmail,
      password,
    })

    if (loginError) {
      setError(loginError)
      return
    }

    setError('')
  }

  return (
    <section className="registration">
      <div className="registration__card">
        <p className="registration__kicker">Pulse Chat</p>
        <h1>Вход в аккаунт</h1>
        <p className="registration__subtitle">
          Введи email и пароль, указанные при регистрации.
        </p>

        <form className="registration__form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">
            Email
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </label>

          <label htmlFor="login-password">
            Пароль
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Минимум 6 символов"
              autoComplete="current-password"
            />
          </label>

          {error && <p className="registration__error">{error}</p>}
          {!hasRegisteredUser && (
            <p className="registration__hint">Аккаунт не найден. Сначала пройди регистрацию.</p>
          )}

          <button type="submit">Войти</button>
        </form>

        <div className="auth-nav">
          <button type="button" className="auth-nav__link" onClick={onBack}>
            Назад
          </button>
          <button type="button" className="auth-nav__link" onClick={onGoToRegistration}>
            Нет аккаунта? Регистрация
          </button>
        </div>
      </div>
    </section>
  )
}

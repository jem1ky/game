import { type FormEvent, useState } from 'react'

interface ChangePasswordData {
  currentPassword: string
  newPassword: string
  confirmNewPassword: string
}

interface ChangePasswordModalProps {
  onClose: () => void
  onChangePassword: (data: ChangePasswordData) => string | null
}

export const ChangePasswordModal = ({ onClose, onChangePassword }: ChangePasswordModalProps) => {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const result = onChangePassword({
      currentPassword,
      newPassword,
      confirmNewPassword,
    })

    if (result) {
      setError(result)
      return
    }

    setError('')
    onClose()
  }

  return (
    <div className="password-modal" role="dialog" aria-modal="true" aria-labelledby="change-pass">
      <div className="password-modal__backdrop" onClick={onClose} aria-hidden="true" />
      <div className="password-modal__card">
        <p className="registration__kicker">Pulse Chat</p>
        <h2 id="change-pass">Смена пароля</h2>
        <p className="registration__subtitle">
          Введи текущий пароль и дважды новый пароль.
        </p>

        <form className="registration__form" onSubmit={handleSubmit}>
          <label htmlFor="current-password">
            Текущий пароль
            <input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
              placeholder="Текущий пароль"
            />
          </label>

          <label htmlFor="new-password">
            Новый пароль
            <input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              autoComplete="new-password"
              placeholder="Минимум 6 символов"
            />
          </label>

          <label htmlFor="new-password-repeat">
            Повтори новый пароль
            <input
              id="new-password-repeat"
              type="password"
              value={confirmNewPassword}
              onChange={(event) => setConfirmNewPassword(event.target.value)}
              autoComplete="new-password"
              placeholder="Повтори новый пароль"
            />
          </label>

          {error && <p className="registration__error">{error}</p>}

          <div className="password-modal__actions">
            <button type="button" className="password-modal__cancel" onClick={onClose}>
              Отмена
            </button>
            <button type="submit">Сохранить пароль</button>
          </div>
        </form>
      </div>
    </div>
  )
}

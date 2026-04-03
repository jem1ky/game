interface AuthChoiceScreenProps {
  onSelectRegister: () => void
  onSelectLogin: () => void
}

export const AuthChoiceScreen = ({
  onSelectRegister,
  onSelectLogin,
}: AuthChoiceScreenProps) => (
  <section className="registration">
    <div className="registration__card auth-choice">
      <p className="registration__kicker">Pulse Chat</p>
      <h1>Добро пожаловать</h1>
      <p className="registration__subtitle">
        Выбери действие, чтобы продолжить работу в мессенджере.
      </p>

      <div className="auth-choice__actions">
        <button type="button" className="auth-choice__primary" onClick={onSelectRegister}>
          Регистрация
        </button>

        <button type="button" className="auth-choice__secondary" onClick={onSelectLogin}>
          Вход в аккаунт
        </button>
      </div>

      <p className="registration__hint">Если аккаунта еще нет, сначала зарегистрируйся.</p>
    </div>
  </section>
)

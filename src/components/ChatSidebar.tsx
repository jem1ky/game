import type { RegisteredUser } from '../features/auth/types'
import type { Chat } from '../features/messenger/types'

interface ChatSidebarProps {
  chats: Chat[]
  user: RegisteredUser
  activeChatId: string
  searchQuery: string
  onSearchChange: (query: string) => void
  onSelectChat: (chatId: string) => void
  onOpenPasswordChange: () => void
  onLogout: () => void
  onResetRegistration: () => void
}

const formatPreviewTime = (isoDate?: string): string => {
  if (!isoDate) {
    return ''
  }

  return new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoDate))
}

const getInitials = (title: string): string =>
  title
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

export const ChatSidebar = ({
  chats,
  user,
  activeChatId,
  searchQuery,
  onSearchChange,
  onSelectChat,
  onOpenPasswordChange,
  onLogout,
  onResetRegistration,
}: ChatSidebarProps) => (
  <aside className="sidebar">
    <div className="sidebar__brand">
      <p className="sidebar__kicker">React + Redux Messenger</p>
      <h1 className="sidebar__title">Pulse Chat</h1>
    </div>

    <div className="sidebar__profile">
      <div className="sidebar__profile-text">
        <strong>{user.fullName}</strong>
        <span>@{user.nickname}</span>
        <span>{user.email}</span>
      </div>
      <div className="sidebar__profile-actions">
        <button type="button" onClick={onOpenPasswordChange}>
          Сменить пароль
        </button>
        <button type="button" onClick={onLogout}>
          Выйти
        </button>
        <button type="button" onClick={onResetRegistration}>
          Удалить профиль
        </button>
      </div>
    </div>

    <label className="sidebar__search" htmlFor="chat-search">
      <span className="visually-hidden">Поиск по чатам</span>
      <input
        id="chat-search"
        type="search"
        value={searchQuery}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Найти чат или сообщение"
        autoComplete="off"
      />
    </label>

    <div className="chat-list">
      {chats.length === 0 && <p className="chat-list__empty">Ничего не найдено по запросу.</p>}

      {chats.map((chat) => {
        const lastMessage = chat.messages.at(-1)
        const isActive = chat.id === activeChatId

        return (
          <button
            key={chat.id}
            type="button"
            className={`chat-list__item${isActive ? ' is-active' : ''}`}
            onClick={() => onSelectChat(chat.id)}
          >
            <span className="chat-list__avatar" style={{ backgroundColor: chat.accent }}>
              {getInitials(chat.title)}
            </span>

            <span className="chat-list__content">
              <span className="chat-list__top-line">
                <strong>{chat.title}</strong>
                <time>{formatPreviewTime(lastMessage?.timestamp)}</time>
              </span>

              <span className="chat-list__preview">
                {lastMessage?.text ?? 'Пока нет сообщений'}
              </span>

              <span className="chat-list__meta">
                <span className={`chat-list__status${chat.isOnline ? ' is-online' : ''}`}>
                  {chat.statusText}
                </span>
                {chat.unreadCount > 0 && (
                  <span className="chat-list__badge">{chat.unreadCount}</span>
                )}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  </aside>
)

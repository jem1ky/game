import { type FormEvent, useEffect, useRef, useState } from 'react'
import type { Chat } from '../features/messenger/types'

interface ConversationViewProps {
  chat?: Chat
  onSendMessage: (chatId: string, text: string) => void
}

const formatMessageTime = (isoDate: string): string =>
  new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoDate))

export const ConversationView = ({ chat, onSendMessage }: ConversationViewProps) => {
  const [draft, setDraft] = useState('')
  const messagesRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = messagesRef.current

    if (!container) {
      return
    }

    container.scrollTop = container.scrollHeight
  }, [chat?.id, chat?.messages.length])

  if (!chat) {
    return (
      <section className="conversation conversation--empty">
        <h2>Выберите чат</h2>
        <p>Слева отображаются все диалоги. Создай первый диалог и отправь сообщение.</p>
      </section>
    )
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const text = draft.trim()
    if (!text) {
      return
    }

    onSendMessage(chat.id, text)
    setDraft('')
  }

  return (
    <section className="conversation">
      <header className="conversation__header">
        <div>
          <h2>{chat.title}</h2>
          <p>{chat.statusText}</p>
        </div>
        <span className={`conversation__presence${chat.isOnline ? ' is-online' : ''}`}>
          {chat.isOnline ? 'online' : 'offline'}
        </span>
      </header>

      <div className="conversation__messages" ref={messagesRef}>
        {chat.messages.map((message) => (
          <article
            key={message.id}
            className={`bubble${message.sender === 'me' ? ' bubble--me' : ' bubble--contact'}`}
          >
            <p>{message.text}</p>
            <time>{formatMessageTime(message.timestamp)}</time>
          </article>
        ))}
      </div>

      <form className="composer" onSubmit={handleSubmit}>
        <label className="visually-hidden" htmlFor="message-input">
          Текст сообщения
        </label>
        <input
          id="message-input"
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Напиши сообщение..."
          autoComplete="off"
        />
        <button type="submit" disabled={draft.trim().length === 0}>
          Отправить
        </button>
      </form>
    </section>
  )
}


export type MessageSender = 'me' | 'contact'

export interface Message {
  id: string
  sender: MessageSender
  text: string
  timestamp: string
}

export interface Chat {
  id: string
  title: string
  statusText: string
  isOnline: boolean
  accent: string
  unreadCount: number
  messages: Message[]
}

export interface MessengerState {
  chats: Chat[]
  activeChatId: string
  searchQuery: string
}


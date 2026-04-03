import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit'
import { initialChats } from './mockChats'
import type { Message, MessengerState } from './types'

const initialState: MessengerState = {
  chats: initialChats,
  activeChatId: initialChats[0]?.id ?? '',
  searchQuery: '',
}

const createMessage = (sender: Message['sender'], text: string): Message => ({
  id: nanoid(),
  sender,
  text,
  timestamp: new Date().toISOString(),
})

const messengerSlice = createSlice({
  name: 'messenger',
  initialState,
  reducers: {
    setActiveChat: (state, action: PayloadAction<string>) => {
      state.activeChatId = action.payload

      const chat = state.chats.find((item) => item.id === action.payload)
      if (chat) {
        chat.unreadCount = 0
      }
    },
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload
    },
    sendMessage: (state, action: PayloadAction<{ chatId: string; text: string }>) => {
      const { chatId, text } = action.payload
      const chat = state.chats.find((item) => item.id === chatId)

      if (!chat) {
        return
      }

      chat.messages.push(createMessage('me', text))
      state.activeChatId = chatId
    },
    receiveMessage: (state, action: PayloadAction<{ chatId: string; text: string }>) => {
      const { chatId, text } = action.payload
      const chat = state.chats.find((item) => item.id === chatId)

      if (!chat) {
        return
      }

      chat.messages.push(createMessage('contact', text))

      if (state.activeChatId !== chatId) {
        chat.unreadCount += 1
      }
    },
  },
})

export const { setActiveChat, setSearchQuery, sendMessage, receiveMessage } = messengerSlice.actions
export default messengerSlice.reducer


import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '../../app/store'
import type { Chat } from './types'

const selectMessengerState = (state: RootState) => state.messenger

const getLastMessageTimestamp = (chat: Chat): number => {
  const message = chat.messages.at(-1)
  if (!message) {
    return 0
  }

  return new Date(message.timestamp).getTime()
}

export const selectActiveChatId = createSelector(
  [selectMessengerState],
  (messenger) => messenger.activeChatId,
)

export const selectSearchQuery = createSelector(
  [selectMessengerState],
  (messenger) => messenger.searchQuery,
)

const selectChats = createSelector([selectMessengerState], (messenger) => messenger.chats)

export const selectSortedChats = createSelector([selectChats], (chats) =>
  [...chats].sort((a, b) => getLastMessageTimestamp(b) - getLastMessageTimestamp(a)),
)

export const selectFilteredChats = createSelector(
  [selectSortedChats, selectSearchQuery],
  (chats, query) => {
    const normalized = query.trim().toLowerCase()

    if (!normalized) {
      return chats
    }

    return chats.filter((chat) => {
      const hasTitleMatch = chat.title.toLowerCase().includes(normalized)
      const hasMessageMatch = chat.messages.some((message) =>
        message.text.toLowerCase().includes(normalized),
      )

      return hasTitleMatch || hasMessageMatch
    })
  },
)

export const selectActiveChat = createSelector(
  [selectChats, selectActiveChatId],
  (chats, activeChatId) => chats.find((chat) => chat.id === activeChatId),
)


import type { Chat } from './types'

const now = Date.now()

const minutesAgo = (minutes: number): string => new Date(now - minutes * 60_000).toISOString()

export const initialChats: Chat[] = [
  {
    id: 'design-team',
    title: 'Design Team',
    statusText: 'Обсуждаем обновление UI',
    isOnline: true,
    accent: '#36d6b5',
    unreadCount: 2,
    messages: [
      {
        id: 'design-1',
        sender: 'contact',
        text: 'Нужно синхронизировать отступы в карточках для mobile.',
        timestamp: minutesAgo(78),
      },
      {
        id: 'design-2',
        sender: 'me',
        text: 'Принял, закину правки в новую ветку сегодня.',
        timestamp: minutesAgo(72),
      },
      {
        id: 'design-3',
        sender: 'contact',
        text: 'Супер, тогда я обновлю макет к ревью.',
        timestamp: minutesAgo(18),
      },
    ],
  },
  {
    id: 'backend',
    title: 'Backend Crew',
    statusText: 'API и вебсокеты',
    isOnline: false,
    accent: '#ff7a18',
    unreadCount: 0,
    messages: [
      {
        id: 'backend-1',
        sender: 'contact',
        text: 'Новый endpoint /messages уже в staging.',
        timestamp: minutesAgo(130),
      },
      {
        id: 'backend-2',
        sender: 'me',
        text: 'Отлично, подключу его после обеда.',
        timestamp: minutesAgo(124),
      },
    ],
  },
  {
    id: 'qa',
    title: 'QA Support',
    statusText: 'Проверка регрессии',
    isOnline: true,
    accent: '#5ca7ff',
    unreadCount: 1,
    messages: [
      {
        id: 'qa-1',
        sender: 'contact',
        text: 'Нашли баг: кнопка отправки не disabled на пустом тексте.',
        timestamp: minutesAgo(45),
      },
    ],
  },
  {
    id: 'random',
    title: 'Weekend Plans',
    statusText: 'Неформальный чат',
    isOnline: false,
    accent: '#f85f73',
    unreadCount: 0,
    messages: [
      {
        id: 'random-1',
        sender: 'me',
        text: 'Кто за поездку за город в субботу?',
        timestamp: minutesAgo(320),
      },
      {
        id: 'random-2',
        sender: 'contact',
        text: 'Я в деле, могу взять машину.',
        timestamp: minutesAgo(305),
      },
    ],
  },
]


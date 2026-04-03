export interface RegisteredUser {
  fullName: string
  nickname: string
  email: string
  password: string
  createdAt: string
}

export interface AuthState {
  registeredUser: RegisteredUser | null
  isAuthenticated: boolean
}

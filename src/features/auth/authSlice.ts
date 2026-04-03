import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { AuthState, RegisteredUser } from './types'

type RegistrationPayload = Omit<RegisteredUser, 'createdAt'>
type ChangePasswordPayload = { newPassword: string }

const initialState: AuthState = {
  registeredUser: null,
  isAuthenticated: false,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    registerUser: (state, action: PayloadAction<RegistrationPayload>) => {
      state.registeredUser = {
        ...action.payload,
        createdAt: new Date().toISOString(),
      }
      state.isAuthenticated = true
    },
    loginUser: (state) => {
      state.isAuthenticated = true
    },
    logoutUser: (state) => {
      state.isAuthenticated = false
    },
    changePassword: (state, action: PayloadAction<ChangePasswordPayload>) => {
      if (!state.registeredUser) {
        return
      }

      state.registeredUser.password = action.payload.newPassword
    },
    clearRegistration: (state) => {
      state.registeredUser = null
      state.isAuthenticated = false
    },
  },
})

export const { registerUser, loginUser, logoutUser, changePassword, clearRegistration } =
  authSlice.actions
export default authSlice.reducer

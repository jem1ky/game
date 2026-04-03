import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '../../app/store'

const selectAuthState = (state: RootState) => state.auth

export const selectRegisteredUser = createSelector(
  [selectAuthState],
  (auth) => auth.registeredUser,
)

export const selectIsAuthenticated = createSelector(
  [selectAuthState],
  (auth) => auth.isAuthenticated,
)

export const selectHasRegisteredUser = createSelector(
  [selectRegisteredUser],
  (registeredUser) => registeredUser !== null,
)

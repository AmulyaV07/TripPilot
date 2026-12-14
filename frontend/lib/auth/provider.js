// Documents the replaceable authentication provider contract.
/**
 * @typedef {{id: string, name: string, email: string, createdAt: string}} AuthSession
 * @typedef {Object} AuthProvider
 * @property {() => AuthSession | null} getSession
 * @property {(values: {email: string, password: string}) => Promise<AuthSession>} signIn
 * @property {(values: {email: string}) => Promise<{email: string, exists: boolean}>} accountFor
 * @property {(values: {name: string, email: string, password: string, termsAccepted: boolean}) => Promise<AuthSession>} signUp
 * @property {(values: {email: string}) => Promise<{accepted: boolean}>} requestPasswordReset
 * @property {(values: {token: string, email?: string, password: string, confirmPassword: string}) => Promise<{updated: boolean}>} resetPassword
 * @property {(values: {email: string}) => Promise<{accepted: boolean}>} resendVerification
 * @property {(values: {currentPassword: string, newPassword: string}) => Promise<void>} changePassword
 * @property {() => Promise<void>} signOut
 */
export {};

import type { Provider } from './contract'

declare module '#auth-utils' {
  interface User { id: string, email: string }
  interface UserSession { provider: Provider }
}

export {}

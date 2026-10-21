export {}

declare global {
  interface Window {
    fakturoDesktop?: {
      readonly platform: 'win32'
      signIn(): Promise<void>
      consumeTicket(): Promise<string | null>
    }
  }
}

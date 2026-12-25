import { AppProviders } from './app/providers'
import { AppRouter } from './app/router'
import { Toaster } from './components/common/toaster'

export default function App() {
  return (
    <AppProviders>
      <AppRouter />
      <Toaster />
    </AppProviders>
  )
}
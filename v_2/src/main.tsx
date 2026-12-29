import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { ErpProvider } from './context/ErpProvider.tsx'
import { SessionProvider } from './context/SessionProvider.tsx'
import './styles/index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SessionProvider>
      <ErpProvider>
        <App />
      </ErpProvider>
    </SessionProvider>
  </StrictMode>,
)

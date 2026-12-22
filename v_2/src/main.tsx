import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { ErpProvider } from './context/ErpProvider.tsx'
import './styles/index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErpProvider>
      <App />
    </ErpProvider>
  </StrictMode>,
)

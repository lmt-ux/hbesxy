import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './ui/theme.css'

const ArchitectureLibrary = lazy(() => import('./ui/ArchitectureLibrary'))
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {new URLSearchParams(location.search).has('architectureLibrary') ? (
      <Suspense fallback={<p>正在载入建筑构件库</p>}>
        <ArchitectureLibrary />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)

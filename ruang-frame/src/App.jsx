import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import BoothController from './features/booth/BoothController.jsx'

// Halaman lain dimuat saat dibutuhkan, supaya pembukaan pertama (dan halaman QR di HP) lebih cepat
const Studio = lazy(() => import('./pages/Studio.jsx'))
const Gallery = lazy(() => import('./pages/Gallery.jsx'))
const Editor = lazy(() => import('./pages/Editor.jsx'))
const Result = lazy(() => import('./pages/Result.jsx'))
const MyCreations = lazy(() => import('./pages/MyCreations.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))
const Share = lazy(() => import('./pages/Share.jsx'))
const CustomFrame = lazy(() => import('./pages/CustomFrame.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))
const RoomHome = lazy(() => import('./pages/RoomHome.jsx'))
const RoomPage = lazy(() => import('./pages/RoomPage.jsx'))

function PageLoader() {
  return (
    <div className="grid min-h-[60dvh] place-items-center">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-blush border-t-rose" />
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/frames" element={<Gallery />} />
            <Route path="/frames/new" element={<CustomFrame />} />
            <Route path="/my" element={<MyCreations />} />
            <Route path="/login" element={<Login />} />
            <Route path="/room" element={<RoomHome />} />
            <Route path="/room/:code" element={<RoomPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Halaman fokus tanpa navbar */}
          <Route path="/studio" element={<Studio />} />
          <Route path="/editor" element={<Editor />} />
          <Route path="/result" element={<Result />} />
          <Route path="/s/:token" element={<Share />} />
        </Routes>
      </Suspense>
      <BoothController />
    </ErrorBoundary>
  )
}

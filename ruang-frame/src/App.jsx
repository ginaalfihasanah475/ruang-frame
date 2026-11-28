import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Studio from './pages/Studio.jsx'
import Gallery from './pages/Gallery.jsx'
import Editor from './pages/Editor.jsx'
import Result from './pages/Result.jsx'
import MyCreations from './pages/MyCreations.jsx'
import Login from './pages/Login.jsx'
import Share from './pages/Share.jsx'
import NotFound from './pages/NotFound.jsx'
import CustomFrame from './pages/CustomFrame.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/frames" element={<Gallery />} />
        <Route path="/frames/new" element={<CustomFrame />} />
        <Route path="/my" element={<MyCreations />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Halaman fokus tanpa navbar */}
      <Route path="/studio" element={<Studio />} />
      <Route path="/editor" element={<Editor />} />
      <Route path="/result" element={<Result />} />
      <Route path="/s/:token" element={<Share />} />
    </Routes>
  )
}

import { BrowserRouter, Routes, Route } from 'react-router-dom'
import NavBar from './components/NavBar'
import ApiKeyGate from './components/ApiKeyGate'
import DrawPage from './pages/DrawPage'
import JournalPage from './pages/JournalPage'
import SettingsPage from './pages/SettingsPage'

function App() {
  return (
    <BrowserRouter>
      <ApiKeyGate>
        <NavBar />
        <Routes>
          <Route path="/" element={<DrawPage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </ApiKeyGate>
    </BrowserRouter>
  )
}

export default App
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import NavBar from './components/NavBar'
import ApiKeyGate from './components/ApiKeyGate'
import DrawPage from './pages/DrawPage'
import JournalPage from './pages/JournalPage'
import SettingsPage from './pages/SettingsPage'
import CustomDrawPage from './pages/CustomDrawPage'

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ApiKeyGate>
        <NavBar />
        <Routes>
          <Route path="/" element={<DrawPage />} />
          <Route path="/custom" element={<CustomDrawPage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </ApiKeyGate>
    </BrowserRouter>
  )
}

export default App
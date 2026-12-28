import {
  BrowserRouter,
  Routes,
  Route,
} from 'react-router-dom'

import GameProvider from './context/GameProvider'
import CloudProvider from './context/CloudProvider'
import SyncChoice from './components/account/SyncChoice'
import AppShell from './components/layout/AppShell'
import Dashboard from './components/dashboard/Dashboard'
import History from './pages/History'
import Achievements from './pages/Achievements'
import Quests from './pages/Quests'
import Campaigns from './pages/Campaigns'
import Shop from './pages/Shop'
import Settings from './pages/Settings'
import Account from './pages/Account'
import Friends from './pages/Friends'
import Privacy from './pages/Privacy'
import NotFound from './pages/NotFound'

function App() {
  return (
    <GameProvider>
      <CloudProvider>
        <BrowserRouter>
          <AppShell>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/quests" element={<Quests />} />
              <Route path="/campaigns" element={<Campaigns />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/journey" element={<History />} />
              <Route path="/character" element={<Achievements />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/account" element={<Account />} />
              <Route path="/friends" element={<Friends />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AppShell>

          <SyncChoice />
        </BrowserRouter>
      </CloudProvider>
    </GameProvider>
  )
}

export default App

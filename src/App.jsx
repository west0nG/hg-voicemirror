import { Routes, Route, useLocation } from 'react-router-dom'
import Onboarding from './pages/Onboarding'
import CheckIn from './pages/CheckIn'
import Dashboard from './pages/Dashboard'
import Brief from './pages/Brief'

function App() {
  const location = useLocation()
  // Brief page is a standalone print document — no app chrome
  const isStandalone = location.pathname === '/brief'

  return (
    <div className={isStandalone ? '' : 'min-h-screen bg-slate-50 pb-16'}>
      <Routes>
        <Route path="/" element={<Onboarding />} />
        <Route path="/checkin" element={<CheckIn />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/brief" element={<Brief />} />
      </Routes>
    </div>
  )
}

export default App

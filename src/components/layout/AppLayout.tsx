import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import './AppLayout.css'

function AppLayout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <div className="container">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

export default AppLayout

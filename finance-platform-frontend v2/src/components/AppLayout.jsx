import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'

export function AppLayout() {
  return (
    <div className="ft-shell">
      <Sidebar />
      <main className="ft-main">
        <div className="ft-container">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'

export function AppLayout() {
  return (
    <div className="app editorial-app">
      <Sidebar />
      <main className="main editorial-main">
        <div className="editorial-container">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

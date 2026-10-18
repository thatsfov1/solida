import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import AppLayout from '../../components/layout/AppLayout'
import HomePage from '../../pages/HomePage'
import WalletPage from '../../pages/WalletPage'
import TransferPage from '../../pages/TransferPage'
import StakingPage from '../../pages/StakingPage'
import HistoryPage from '../../pages/HistoryPage'
import DashboardPage from '../../pages/DashboardPage'
import NotFoundPage from '../../pages/NotFoundPage'
import RouteErrorPage from '../../pages/RouteErrorPage'

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'wallet', element: <WalletPage /> },
      { path: 'transfer', element: <TransferPage /> },
      { path: 'staking', element: <StakingPage /> },
      { path: 'history', element: <HistoryPage /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])

function AppRouter() {
  return <RouterProvider router={router} />
}

export default AppRouter

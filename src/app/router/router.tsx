import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppLayout from '../../components/layout/AppLayout'
import HomePage from '../../pages/HomePage'
import WalletPage from '../../pages/WalletPage'
import TransferPage from '../../pages/TransferPage'
import StakingPage from '../../pages/StakingPage'
import HistoryPage from '../../pages/HistoryPage'
import DashboardPage from '../../pages/DashboardPage'
import NotFoundPage from '../../pages/NotFoundPage'

function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="wallet" element={<WalletPage />} />
          <Route path="transfer" element={<TransferPage />} />
          <Route path="staking" element={<StakingPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default AppRouter

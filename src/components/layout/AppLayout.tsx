import { Outlet } from 'react-router-dom'
import Footer from './Footer'
import Navbar from './Navbar'
import { Container } from '../ui/Container'

function AppLayout() {
  return (
    <div className="flex flex-col min-h-[100svh]">
      <a
        className="fixed z-20 top-2 left-2 -translate-y-[160%] py-2 px-3 rounded-lg text-white bg-text-h text-xs no-underline focus:translate-y-0"
        href="#main-content"
      >
        Skip to main content
      </a>
      <Navbar />
      <div
        className="py-[7px] px-5 md:px-8 xl:px-12 border-b border-border text-warning bg-warning-bg text-[11px] text-center"
        role="status"
      >
        Sepolia testnet · Use test funds only
      </div>
      <main id="main-content" className="flex-1 pt-2">
        <Container>
          <Outlet />
        </Container>
      </main>
      <Footer />
    </div>
  )
}

export default AppLayout

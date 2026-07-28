import { sepoliaExplorerBaseUrl } from '../../config/tokens'
import './Footer.css'

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer-content">
        <div className="site-footer-brand">
          <span className="site-footer-title">Solida</span>
          <span>Engineering thesis prototype</span>
        </div>

        <p className="site-footer-note">Sepolia testnet · Use test funds only · No security audit</p>

        <div className="site-footer-tech">
          <span>React · wagmi/viem · Aave v3</span>
          <a
            href={sepoliaExplorerBaseUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Open Sepolia Etherscan in a new tab"
          >
            Sepolia Etherscan
          </a>
          <a
            href="https://github.com/thatsfov1/dyplom-web3"
            target="_blank"
            rel="noreferrer"
            aria-label="Open the Solida project repository in a new tab"
          >
            Project repository
          </a>
        </div>
      </div>
    </footer>
  )
}

export default Footer

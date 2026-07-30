import { sepoliaExplorerBaseUrl } from '../../config/tokens'
import { CONTAINER, cx } from '../ui/classNames'

const FOOTER_LINK =
  'text-accent no-underline hover:underline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]'

function Footer() {
  return (
    <footer className="mt-12 border-t border-border bg-surface">
      <div
        className={cx(
          CONTAINER,
          'grid grid-cols-1 min-[900px]:grid-cols-[minmax(180px,1fr)_auto_minmax(260px,1fr)] items-center gap-3 min-[900px]:gap-5 min-h-[88px] py-[18px] text-[11px] text-center min-[900px]:text-left',
        )}
      >
        <div className="grid gap-0.5 text-text">
          <span className="text-text-h text-[13px] font-[650] tracking-[0.03em]">Solida</span>
          <span>Engineering thesis prototype</span>
        </div>

        <p className="m-0 text-warning text-center">
          Sepolia testnet · Use test funds only · No security audit
        </p>

        <div className="flex flex-wrap justify-center min-[900px]:justify-end gap-y-2 gap-x-3.5 text-text">
          <span>React · wagmi/viem · Aave v3</span>
          <a
            href={sepoliaExplorerBaseUrl}
            target="_blank"
            rel="noreferrer"
            aria-label="Open Sepolia Etherscan in a new tab"
            className={FOOTER_LINK}
          >
            Sepolia Etherscan
          </a>
          <a
            href="https://github.com/thatsfov1/dyplom-web3"
            target="_blank"
            rel="noreferrer"
            aria-label="Open the Solida project repository in a new tab"
            className={FOOTER_LINK}
          >
            Project repository
          </a>
        </div>
      </div>
    </footer>
  )
}

export default Footer

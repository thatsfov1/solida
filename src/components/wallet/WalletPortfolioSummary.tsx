import { useConnection } from 'wagmi'
import { useCurrentUsername } from '../../hooks/useUsernameRegistry'
import { useStablecoinBalances } from '../../hooks/useStablecoinBalances'
import { aggregateNominal, formatNominalAmount } from '../../utils/dashboardAggregate'
import { shortenHash } from '../../utils/shortenHash'
import CopyButton from '../ui/CopyButton'
import { Panel } from '../ui/Panel'

const NOMINAL_UNAVAILABLE_REASON = 'Wallet balances are still loading or unavailable.'

// The page's primary, largest visual element: a single blended total across
// the connected wallet's configured stablecoins, plus just enough identity
// (network, address, username) to avoid repeating what's already in the
// navbar. Assumes each stablecoin holds its $1 peg - see aggregateNominal.
function WalletPortfolioSummary() {
  const { address } = useConnection()
  const { username } = useCurrentUsername(address)
  const { balances, isLoading } = useStablecoinBalances()

  const nominal = aggregateNominal(
    balances.map((entry) => ({
      amount: entry.balance,
      decimals: entry.token.decimals,
      blocked: entry.isError,
    })),
    NOMINAL_UNAVAILABLE_REASON,
  )
  const showSkeleton = isLoading && nominal.status === 'unavailable'

  return (
    <Panel wide>
      <span className="text-[11px] uppercase tracking-[0.05em] text-text">Portfolio value (nominal)</span>

      {showSkeleton ? (
        <span
          className="mt-2 block h-10 w-56 max-w-full rounded skeleton-gradient motion-safe:animate-[overview-skeleton-shimmer_1.4s_ease-in-out_infinite]"
          aria-hidden="true"
        />
      ) : nominal.status === 'available' ? (
        <div className="mt-1 text-4xl md:text-5xl font-mono font-semibold text-text-h leading-tight">
          {formatNominalAmount(nominal.amountRaw)}
        </div>
      ) : (
        <div className="mt-1">
          <span className="text-2xl text-text-h">Unavailable</span>
          <p className="mt-1 text-[11px] text-text">{nominal.reason}</p>
        </div>
      )}

      <p className="mt-1 text-[11px] text-text">Based on configured test stablecoin balances.</p>

      <div className="mt-5 pt-4 border-t border-border flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="inline-flex items-center text-[11px] uppercase tracking-[0.04em] text-accent bg-accent-bg border border-accent-border rounded-full py-0.5 px-2.5">
          Sepolia testnet
        </span>
        {address && (
          <span className="inline-flex items-center gap-2 text-[13px] font-mono text-text-h">
            {shortenHash(address)}
            <CopyButton value={address} label="wallet address" />
          </span>
        )}
        {username && <span className="text-[13px] text-text-h">@{username}</span>}
      </div>
    </Panel>
  )
}

export default WalletPortfolioSummary

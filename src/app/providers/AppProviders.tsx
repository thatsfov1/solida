import type { ReactNode } from 'react'
import { WagmiProvider } from 'wagmi'
import { QueryClientProvider } from '@tanstack/react-query'
import { ApolloProvider } from '@apollo/client/react'
import { queryClient, wagmiConfig } from '../../config/web3'
import { aaveApolloClient } from '../../config/apollo'
import { TooltipProvider } from '../../components/ui/Tooltip'

function AppProviders({ children }: { children: ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <ApolloProvider client={aaveApolloClient}>
          <TooltipProvider>{children}</TooltipProvider>
        </ApolloProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
}

export default AppProviders

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { WagmiProvider } from 'wagmi'
import { QueryClientProvider } from '@tanstack/react-query'
import { ApolloProvider } from '@apollo/client/react'
import './styles/tokens.css'
import './styles/reset.css'
import App from './App.jsx'
import { queryClient, wagmiConfig } from './config/web3'
import { aaveApolloClient } from './config/apollo'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <ApolloProvider client={aaveApolloClient}>
          <App />
        </ApolloProvider>
      </QueryClientProvider>
    </WagmiProvider>
  </StrictMode>,
)

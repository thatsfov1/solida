import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client'
import { aaveSubgraphUrl } from './history'

export const isAaveSubgraphConfigured = Boolean(aaveSubgraphUrl)

// `useAaveHistory` always passes `skip: true` when `isAaveSubgraphConfigured`
// is false, so this link is never actually invoked in that case - it only
// exists so `<ApolloProvider>` always has a valid client to render with.
export const aaveApolloClient = new ApolloClient({
  link: new HttpLink({ uri: aaveSubgraphUrl ?? 'about:blank' }),
  cache: new InMemoryCache(),
})

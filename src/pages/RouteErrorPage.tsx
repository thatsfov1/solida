import { useRouteError } from 'react-router-dom'
import EmptyState from '../components/ui/EmptyState'
import { Container } from '../components/ui/Container'
import { BTN, BTN_OUTLINE } from '../components/ui/classNames'

// Rendered by the router's errorElement when a route throws while rendering.
// It sits outside AppLayout (the layout itself may be what threw), so it
// supplies its own Container.
function RouteErrorPage() {
  console.error(useRouteError())

  return (
    <Container>
      <div className="pt-8">
        <EmptyState
          title="Something went wrong"
          description="An unexpected error occurred while displaying this page. Your wallet and funds are not affected."
          action={
            <div className="flex flex-wrap gap-3">
              {/* A full page load, so the failed render state is discarded. */}
              <a href="/" className={BTN}>
                Back to Home
              </a>
              <button type="button" className={BTN_OUTLINE} onClick={() => window.location.reload()}>
                Reload page
              </button>
            </div>
          }
        />
      </div>
    </Container>
  )
}

export default RouteErrorPage

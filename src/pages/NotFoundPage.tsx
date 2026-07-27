import { Link } from 'react-router-dom'
import EmptyState from '../components/ui/EmptyState'

function NotFoundPage() {
  return (
    <EmptyState
      title="Page not found"
      description="The page you're looking for doesn't exist."
      action={
        <Link to="/" className="btn">
          Back to Home
        </Link>
      }
    />
  )
}

export default NotFoundPage

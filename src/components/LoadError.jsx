import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import ErrorMessage from '@/components/ErrorMessage'

export default function LoadError({ error }) {
  return (
    <div className="space-y-4">
      <title>Not available · RELAY</title>
      <Link to="/app/endpoints" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" />All endpoints
      </Link>
      <ErrorMessage error={error} />
    </div>
  )
}

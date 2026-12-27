import { useState } from 'react'
import { usePolling } from '@/hooks/usePolling'
import { timeAgo } from '@/lib/utils'

export default function TimeAgo({ value, className }) {
  const [, refresh] = useState(0)
  usePolling(() => refresh((n) => n + 1), 30000)
  return <time className={className} dateTime={value} title={new Date(value).toLocaleString()}>{timeAgo(value)}</time>
}

import { useEffect, useState } from 'react'
import { KeyRound, Pencil, Plus, RotateCw, Send, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { createDestination, deleteDestination, listDestinations, replayMissed, rotateSecret, updateDestination } from '@/api/destinations'
import ConfirmDialog from '@/components/ConfirmDialog'
import EmptyState from '@/components/EmptyState'
import ErrorMessage from '@/components/ErrorMessage'
import SecretDialog from '@/components/SecretDialog'
import StatusBadge from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { timeAgo } from '@/lib/utils'

function IconAction({ label, onClick, children }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" variant="ghost" size="icon-sm" onClick={onClick} aria-label={label}>{children}</Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

function DestinationDialog({ endpointId, destination, onClose, onSaved }) {
  const [name, setName] = useState(destination?.name ?? '')
  const [url, setUrl] = useState(destination?.url ?? '')
  const [timeoutMs, setTimeoutMs] = useState(destination?.timeoutMs ?? '')
  const [headers, setHeaders] = useState(Object.entries(destination?.customHeaders ?? {}))
  const [filter, setFilter] = useState(() => (destination?.filter ?? []).map(({ field, op, value }) => ({ field, op, value: value === undefined ? '' : String(value) })))
  const [forwardPath, setForwardPath] = useState(destination?.forwardPath ?? false)
  const [template, setTemplate] = useState(destination?.template ? JSON.stringify(destination.template, null, 2) : '')
  const [templateError, setTemplateError] = useState(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(null)

  const urlError = error?.details?.find((d) => d.path === 'body.url')?.message
  const badHeader = error?.details?.find((d) => d.path.startsWith('body.customHeaders.'))?.path.slice('body.customHeaders.'.length)
  const badCondition = error?.details?.find((d) => d.path.startsWith('body.filter.'))
  const badTemplate = templateError ?? error?.details?.find((d) => d.path === 'body.template')?.message
  const setHeader = (index, position, value) =>
    setHeaders((rows) => rows.map((row, i) => (i === index ? row.with(position, value) : row)))
  const setCondition = (index, change) => setFilter((rows) => rows.map((row, i) => (i === index ? { ...row, ...change } : row)))

  async function submit(e) {
    e.preventDefault()
    setError(null)
    setTemplateError(null)
    let parsedTemplate = null
    try {
      if (template.trim()) parsedTemplate = JSON.parse(template)
    } catch (err) {
      setTemplateError(`Not valid JSON: ${err.message}`)
      return
    }
    setPending(true)
    const rows = filter.filter(({ field, op, value }) => field.trim() || value || op === 'exists')
    setFilter(rows)
    const conditions = rows.map(({ field, op, value }) => ({ field: field.trim(), op, ...(op !== 'exists' && { value }) }))
    const body = {
      name,
      url,
      customHeaders: Object.fromEntries(headers.filter(([key]) => key.trim())),
      filter: conditions.length ? conditions : null,
      forwardPath,
      template: parsedTemplate,
      ...(timeoutMs !== '' && { timeoutMs: Number(timeoutMs) }),
    }
    try {
      onSaved(destination ? await updateDestination(destination.id, body) : await createDestination(endpointId, body), !destination)
    } catch (err) {
      setError(err)
      setPending(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{destination ? 'Edit destination' : 'Add destination'}</DialogTitle>
            <DialogDescription>Captured events are forwarded here as signed HTTP requests.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="destination-name">Name</Label>
            <Input id="destination-name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="destination-url">URL</Label>
            <Input
              id="destination-url"
              type="url"
              required
              maxLength={2048}
              placeholder="https://api.example.com/webhooks"
              className="font-mono"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              aria-invalid={Boolean(urlError)}
              aria-describedby={urlError ? 'destination-url-error' : undefined}
            />
            {urlError && <p id="destination-url-error" className="text-sm text-destructive">{urlError}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="destination-timeout">Timeout (ms)</Label>
            <Input id="destination-timeout" type="number" min={1000} max={30000} step={1} placeholder="10000" value={timeoutMs} onChange={(e) => setTimeoutMs(e.target.value)} />
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Custom headers</legend>
            {headers.map(([key, value], i) => (
              <div key={i} className="flex gap-2">
                <Input aria-label={`Header ${i + 1} name`} className="font-mono" placeholder="x-api-key" value={key} onChange={(e) => setHeader(i, 0, e.target.value)} />
                <Input aria-label={`Header ${i + 1} value`} className="font-mono" placeholder="value" value={value} onChange={(e) => setHeader(i, 1, e.target.value)} />
                <IconAction label="Remove header" onClick={() => setHeaders((rows) => rows.filter((_, j) => j !== i))}><X /></IconAction>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setHeaders((rows) => [...rows, ['', '']])}><Plus />Add header</Button>
            {badHeader && <p className="text-sm text-destructive">The name or value of “{badHeader}” cannot be sent as a header.</p>}
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Filter</legend>
            <p className="text-xs text-muted-foreground">Only events that match every condition are sent. Leave empty to send all events.</p>
            {filter.map((row, i) => (
              <div key={i} className="flex flex-wrap gap-2 sm:flex-nowrap">
                <Input aria-label={`Condition ${i + 1} field`} className="font-mono" placeholder="body.type" value={row.field} onChange={(e) => setCondition(i, { field: e.target.value })} />
                <Select value={row.op} onValueChange={(op) => setCondition(i, { op })}>
                  <SelectTrigger className="w-28 shrink-0" aria-label={`Condition ${i + 1} rule`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="equals">is</SelectItem>
                    <SelectItem value="not_equals">is not</SelectItem>
                    <SelectItem value="exists">exists</SelectItem>
                  </SelectContent>
                </Select>
                {row.op !== 'exists' && (
                  <Input aria-label={`Condition ${i + 1} value`} className="font-mono" placeholder="payment.captured" value={row.value} onChange={(e) => setCondition(i, { value: e.target.value })} />
                )}
                <IconAction label="Remove condition" onClick={() => setFilter((rows) => rows.filter((_, j) => j !== i))}><X /></IconAction>
              </div>
            ))}
            {filter.length < 10 && (
              <Button type="button" variant="outline" size="sm" onClick={() => setFilter((rows) => [...rows, { field: '', op: 'equals', value: '' }])}><Plus />Add condition</Button>
            )}
            {badCondition && <p className="text-sm text-destructive">Condition {Number(badCondition.path.split('.')[2]) + 1}: {badCondition.message}</p>}
            <p className="text-xs text-muted-foreground">Fields: <code className="font-mono">method</code>, <code className="font-mono">header.x-event</code> or <code className="font-mono">body.data.type</code>.</p>
          </fieldset>
          <div className="space-y-2">
            <Label htmlFor="destination-template">Body template</Label>
            <Textarea
              id="destination-template"
              rows={4}
              spellCheck={false}
              placeholder={'{ "text": "Order {{body.id}} is {{body.status}}" }'}
              className="font-mono"
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              aria-invalid={Boolean(badTemplate)}
              aria-describedby="destination-template-hint"
            />
            {badTemplate && <p className="text-sm text-destructive">{badTemplate}</p>}
            <p id="destination-template-hint" className="text-xs text-muted-foreground">
              JSON to send instead of the original body. Use <code className="font-mono">{'{{body.id}}'}</code>, <code className="font-mono">{'{{header.x-event}}'}</code> or <code className="font-mono">{'{{event.id}}'}</code>. Leave empty to send the original.
            </p>
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label htmlFor="destination-forward-path">Add the captured path and query to the URL</Label>
              <p className="mt-1 text-xs text-muted-foreground">The sender chooses that path. Turn it on only if every path below your URL may be called.</p>
            </div>
            <Switch id="destination-forward-path" checked={forwardPath} onCheckedChange={setForwardPath} />
          </div>
          <ErrorMessage error={urlError || badHeader || badCondition || badTemplate ? null : error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="brand" disabled={pending}>{destination ? 'Save' : 'Add destination'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function DestinationsPanel({ endpointId }) {
  const [destinations, setDestinations] = useState(null)
  const [error, setError] = useState(null)
  const [editing, setEditing] = useState(null)
  const [secret, setSecret] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [toggling, setToggling] = useState([])

  useEffect(() => {
    let active = true
    listDestinations(endpointId)
      .then((list) => active && setDestinations(list))
      .catch((err) => active && setError(err))
    return () => {
      active = false
    }
  }, [endpointId])

  const replace = (saved) => setDestinations((list) => list.map((d) => (d.id === saved.id ? { ...d, ...saved } : d)))

  function saved(destination, created) {
    setEditing(null)
    if (created) {
      const { signingSecret, ...rest } = destination
      setDestinations((list) => [...list, rest])
      setSecret({ name: rest.name, value: signingSecret })
    } else {
      replace(destination)
      toast.success('Destination saved')
    }
  }

  async function toggle(destination, isActive) {
    setToggling((ids) => [...ids, destination.id])
    try {
      replace(await updateDestination(destination.id, { isActive }))
      if (isActive && destination.failingSince) {
        toast.success(`${destination.name} is on again`, { action: { label: 'Replay missed events', onClick: () => setDialog({ type: 'replay', destination }) } })
      }
    } catch (err) {
      toast.error(err.message)
    }
    setToggling((ids) => ids.filter((id) => id !== destination.id))
  }

  async function replay(destination) {
    const { replayed, hasMore } = await replayMissed(destination.id)
    if (replayed === 0) {
      toast.info('No missed events to replay')
      return
    }
    toast.success(`${replayed} ${replayed === 1 ? 'event' : 'events'} queued${hasMore ? '. Run it again for the rest' : ''}`)
  }

  const closeDialog = (open) => !open && setDialog((d) => ({ ...d, type: null }))

  if (error) return <ErrorMessage error={error} />
  if (!destinations) return <div className="space-y-3">{[0, 1].map((i) => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Every captured event is forwarded to each active destination whose filter it matches.</p>
        <Button variant="brand" onClick={() => setEditing({})}><Plus />Add destination</Button>
      </div>

      {destinations.length === 0 ? (
        <EmptyState icon={Send} title="No destinations yet" description="Add a URL and RELAY forwards every new event to it, with retries and a signed request.">
          <Button variant="brand" onClick={() => setEditing({})}><Plus />Add your first destination</Button>
        </EmptyState>
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          {destinations.map((destination) => {
            const failingFor = destination.failingSince && timeAgo(destination.failingSince)
            return (
              <li key={destination.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
                <div className="min-w-0 flex-1 basis-64 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{destination.name}</p>
                    {destination.failingSince && <StatusBadge status={destination.isActive ? 'failing' : 'paused'} />}
                  </div>
                  <p className="break-all font-mono text-xs text-muted-foreground">{destination.url}</p>
                  {destination.failingSince && (
                    <p className="text-xs text-muted-foreground">
                      {failingFor.includes('ago') ? 'Failing, first seen ' : 'No successful delivery since '}
                      <time dateTime={destination.failingSince} title={new Date(destination.failingSince).toLocaleString()}>{failingFor}</time>
                    </p>
                  )}
                </div>
                <span className="font-mono text-xs text-muted-foreground">{destination.timeoutMs} ms</span>
                {destination.filter?.length ? (
                  <span className="text-xs text-muted-foreground">{destination.filter.length} {destination.filter.length === 1 ? 'condition' : 'conditions'}</span>
                ) : null}
                <Switch checked={destination.isActive} disabled={toggling.includes(destination.id)} onCheckedChange={(on) => toggle(destination, on)} aria-label={`${destination.name} active`} />
                <div className="flex">
                  {destination.isActive && (
                    <IconAction label="Replay missed events" onClick={() => setDialog({ type: 'replay', destination })}><RotateCw /></IconAction>
                  )}
                  <IconAction label="Edit" onClick={() => setEditing(destination)}><Pencil /></IconAction>
                  <IconAction label="Rotate secret" onClick={() => setDialog({ type: 'rotate', destination })}><KeyRound /></IconAction>
                  <IconAction label="Delete" onClick={() => setDialog({ type: 'delete', destination })}><Trash2 /></IconAction>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {editing && <DestinationDialog endpointId={endpointId} destination={editing.id ? editing : null} onClose={() => setEditing(null)} onSaved={saved} />}
      {secret && (
        <SecretDialog
          title="Signing secret"
          description={`Use it to verify the HMAC signature on every delivery to ${secret.name}.`}
          value={secret.value}
          copyLabel="Copy secret"
          onClose={() => setSecret(null)}
        />
      )}

      <ConfirmDialog
        open={dialog?.type === 'replay'}
        onOpenChange={closeDialog}
        title="Replay missed events?"
        description={`Sends every event stored since ${dialog?.destination?.name} was added that never reached it, including events from while it was off. Events already delivered are skipped.`}
        confirmLabel="Replay"
        onConfirm={() => replay(dialog.destination)}
      />
      <ConfirmDialog
        open={dialog?.type === 'rotate'}
        onOpenChange={closeDialog}
        title="Rotate signing secret?"
        description="The current secret stops working immediately. Update your server with the new one."
        confirmLabel="Rotate"
        destructive
        onConfirm={async () => {
          const { signingSecret } = await rotateSecret(dialog.destination.id)
          setSecret({ name: dialog.destination.name, value: signingSecret })
        }}
      />
      <ConfirmDialog
        open={dialog?.type === 'delete'}
        onOpenChange={closeDialog}
        title="Delete destination?"
        description={`Events are no longer forwarded to ${dialog?.destination?.name}.`}
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          await deleteDestination(dialog.destination.id)
          setDestinations((list) => list.filter((d) => d.id !== dialog.destination.id))
          toast.success('Destination deleted')
        }}
      />
    </div>
  )
}

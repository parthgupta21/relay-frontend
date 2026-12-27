import { useState } from 'react'
import { toast } from 'sonner'
import { updateEndpoint } from '@/api/endpoints'
import ConfirmDialog from '@/components/ConfirmDialog'
import ErrorMessage from '@/components/ErrorMessage'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { timeAgo } from '@/lib/utils'

const SENDERS = {
  stripe: 'Stripe',
  github: 'GitHub',
  shopify: 'Shopify',
  razorpay: 'Razorpay',
  hmac: 'Other (HMAC-SHA256)',
}

function SignatureForm({ endpoint, onSaved, onCancel }) {
  const current = endpoint.verification
  const [type, setType] = useState(current?.type ?? 'stripe')
  const [secret, setSecret] = useState('')
  const [header, setHeader] = useState(current?.header ?? '')
  const [encoding, setEncoding] = useState(current?.encoding ?? 'hex')
  const [prefix, setPrefix] = useState(current?.prefix ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function save(e) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    const verification = { type, secret, ...(type === 'hmac' && { header, encoding, ...(prefix && { prefix }) }) }
    try {
      onSaved(await updateEndpoint(endpoint.id, { verification }))
      toast.success('Signature check is on')
    } catch (err) {
      setError(err)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="signature-sender">Sender</Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger id="signature-sender" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(SENDERS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {type === 'hmac' && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="signature-header">Header</Label>
            <Input id="signature-header" className="font-mono" required maxLength={100} placeholder="x-signature" value={header} onChange={(e) => setHeader(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="signature-encoding">Encoding</Label>
            <Select value={encoding} onValueChange={setEncoding}>
              <SelectTrigger id="signature-encoding" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="hex">Hex</SelectItem>
                <SelectItem value="base64">Base64</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="signature-prefix">Prefix (optional)</Label>
            <Input id="signature-prefix" className="font-mono" maxLength={50} placeholder="sha256=" value={prefix} onChange={(e) => setPrefix(e.target.value)} />
          </div>
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="signature-secret">Signing secret</Label>
        <Input id="signature-secret" type="password" autoComplete="new-password" required minLength={8} maxLength={500} value={secret} onChange={(e) => setSecret(e.target.value)} />
        <p className="text-xs text-muted-foreground">Copy it from the sender's webhook settings. It is stored encrypted and not shown again.</p>
      </div>
      <ErrorMessage error={error} />
      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>Turn on</Button>
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  )
}

export default function SignatureCheck({ endpoint, onChange }) {
  const { verification, lastRefusedAt } = endpoint
  const [editing, setEditing] = useState(false)
  const [turningOff, setTurningOff] = useState(false)

  return (
    <div className="space-y-4 rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <p className="text-sm font-medium">Signature check</p>
          <p className="text-sm text-muted-foreground">
            {verification
              ? `On for ${SENDERS[verification.type]}. Requests without a valid signature get a 401 and are not stored.`
              : 'Refuse requests that the sender did not sign.'}
          </p>
          {lastRefusedAt && (
            <p className="mt-1 text-xs text-muted-foreground">
              Last refused request: <time dateTime={lastRefusedAt} title={new Date(lastRefusedAt).toLocaleString()}>{timeAgo(lastRefusedAt)}</time>
            </p>
          )}
        </div>
        {!editing && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setEditing(true)}>{verification ? 'Change' : 'Set up'}</Button>
            {verification && <Button variant="outline" onClick={() => setTurningOff(true)}>Turn off</Button>}
          </div>
        )}
      </div>
      {editing && (
        <SignatureForm
          endpoint={endpoint}
          onCancel={() => setEditing(false)}
          onSaved={(updated) => {
            onChange(updated)
            setEditing(false)
          }}
        />
      )}
      <ConfirmDialog
        open={turningOff}
        onOpenChange={setTurningOff}
        title="Turn off the signature check?"
        description="Anyone who knows the URL can then send events. The signing secret is deleted."
        confirmLabel="Turn off"
        destructive
        onConfirm={async () => {
          onChange(await updateEndpoint(endpoint.id, { verification: null }))
          toast.success('Signature check is off')
        }}
      />
    </div>
  )
}

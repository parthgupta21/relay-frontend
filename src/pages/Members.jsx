import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Trash2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { inviteMember, leaveWorkspace, listMembers, removeMember, revokeInvite } from '@/api/members'
import ConfirmDialog from '@/components/ConfirmDialog'
import ErrorMessage from '@/components/ErrorMessage'
import PageHeader from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'

const formatDate = (value) => new Date(value).toLocaleDateString()

function Person({ email, note, badge, action }) {
  return (
    <li className="flex items-center gap-4 p-4">
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          <span className="min-w-0 truncate">{email}</span>
          {badge && <Badge variant="outline">{badge}</Badge>}
        </p>
        {note && <p className="text-xs text-muted-foreground">{note}</p>}
      </div>
      {action}
    </li>
  )
}

export default function Members() {
  const { me } = useOutletContext()
  const [people, setPeople] = useState(null)
  const [error, setError] = useState(null)
  const [inviting, setInviting] = useState(false)
  const [email, setEmail] = useState('')
  const [removing, setRemoving] = useState(null)
  const [leaving, setLeaving] = useState(false)
  const isOwner = me.workspace.role === 'owner'

  useEffect(() => {
    let active = true
    listMembers()
      .then((list) => active && setPeople(list))
      .catch((err) => active && setError(err))
    return () => {
      active = false
    }
  }, [])

  const removeButton = (person, invite) =>
    isOwner && (
      <Button variant="ghost" size="icon-sm" onClick={() => setRemoving({ ...person, invite })} aria-label={`${invite ? 'Revoke the invitation for' : 'Remove'} ${person.email}`}><Trash2 /></Button>
    )

  if (error) return <ErrorMessage error={error} />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Members"
        description={isOwner ? 'Members can do everything here except manage people and API tokens.' : `You work in the workspace of ${people?.owner.email ?? 'its owner'}.`}
        actions={
          isOwner ? (
            <Button variant="brand" disabled={!people || !me.user.emailVerified} onClick={() => setInviting(true)}><UserPlus />Invite</Button>
          ) : (
            <Button variant="outline" onClick={() => setLeaving(true)}>Leave workspace</Button>
          )
        }
      />

      {!people ? (
        <Skeleton className="h-40 rounded-xl" />
      ) : (
        <ul className="divide-y rounded-xl border bg-card">
          <Person email={people.owner.email} badge="Owner" />
          {people.members.map((member) => (
            <Person key={member.id} email={member.email} note={`Joined ${formatDate(member.joinedAt)}`} action={removeButton(member, false)} />
          ))}
          {people.invites.map((invite) => (
            <Person key={invite.id} email={invite.email} badge="Invited" note={`Link works until ${formatDate(invite.expiresAt)}`} action={removeButton(invite, true)} />
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={inviting}
        onOpenChange={setInviting}
        title="Invite a member"
        description="They get an email with a link that works for 7 days, only for an account with this address."
        confirmLabel="Send invitation"
        onConfirm={async () => {
          const invite = await inviteMember(email)
          setPeople((list) => ({ ...list, invites: [...list.invites.filter((i) => i.email !== invite.email), invite] }))
          setEmail('')
          toast.success(`Invitation sent to ${invite.email}`)
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="invite-email">Email</Label>
          <Input id="invite-email" type="email" required maxLength={255} autoComplete="off" placeholder="colleague@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={removing?.invite ? 'Revoke invitation?' : 'Remove member?'}
        description={removing?.invite ? `The link sent to ${removing.email} stops working.` : `${removing?.email ?? 'This person'} loses access to this workspace immediately.`}
        confirmLabel={removing?.invite ? 'Revoke' : 'Remove'}
        destructive
        onConfirm={async () => {
          const { id, invite } = removing
          await (invite ? revokeInvite(id) : removeMember(id))
          const without = (list) => list.filter((person) => person.id !== id)
          setPeople((list) => ({ ...list, members: without(list.members), invites: without(list.invites) }))
          toast.success(invite ? 'Invitation revoked' : 'Member removed')
        }}
      />

      <ConfirmDialog
        open={leaving}
        onOpenChange={setLeaving}
        title="Leave this workspace?"
        description="You lose access immediately. The owner can invite you again."
        confirmLabel="Leave"
        destructive
        onConfirm={async () => {
          await leaveWorkspace()
          window.location.assign('/app/endpoints')
        }}
      />
    </div>
  )
}

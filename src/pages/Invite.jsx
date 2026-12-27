import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { logout } from '@/api/auth'
import { acceptInvite } from '@/api/members'
import AuthCard from '@/components/AuthCard'
import ErrorMessage from '@/components/ErrorMessage'
import { Button } from '@/components/ui/button'
import { useMe } from '@/hooks/useMe'

export default function Invite() {
  const token = useSearchParams()[0].get('token')
  const navigate = useNavigate()
  const { me, loading, error } = useMe()
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState(null)
  const signIn = { to: '/login', state: { from: `/invite?token=${encodeURIComponent(token)}` } }

  async function join() {
    setJoining(true)
    setJoinError(null)
    try {
      await acceptInvite(token)
      window.location.assign('/app/endpoints')
    } catch (err) {
      setJoinError(err)
      setJoining(false)
    }
  }

  async function changeAccount() {
    await logout().catch(() => {})
    navigate(signIn.to, { state: signIn.state })
  }

  if (!token) return <AuthCard title="Invitation link incomplete" description="Open the full link from the email, or ask for a new invitation." />
  if (loading) return <AuthCard title="Workspace invitation" description="Please wait..." />

  if (error?.status === 401) {
    return (
      <AuthCard title="Workspace invitation" description="Sign in with the email address that was invited. If you have no account yet, create one with that address, then open the link again.">
        <Button variant="brand" className="w-full" asChild><Link {...signIn}>Sign in</Link></Button>
        <Button variant="outline" className="w-full" asChild><Link to="/register">Create account</Link></Button>
      </AuthCard>
    )
  }
  if (error) return <AuthCard title="Workspace invitation"><ErrorMessage error={error} /></AuthCard>

  return (
    <AuthCard title="Workspace invitation" description={`You are signed in as ${me.user.email}.`}>
      <ErrorMessage error={joinError} />
      <Button variant="brand" className="w-full" disabled={joining} onClick={join}>Join workspace</Button>
      <Button variant="outline" className="w-full" onClick={changeAccount}>Use another account</Button>
    </AuthCard>
  )
}

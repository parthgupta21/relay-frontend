import { apiFetch } from './client'

export const listMembers = () => apiFetch('/members')
export const inviteMember = (email) => apiFetch('/members/invites', { method: 'POST', body: { email } })
export const revokeInvite = (id) => apiFetch(`/members/invites/${id}`, { method: 'DELETE' })
export const removeMember = (id) => apiFetch(`/members/${id}`, { method: 'DELETE' })
export const leaveWorkspace = () => apiFetch('/members/leave', { method: 'POST' })
export const acceptInvite = (token) => apiFetch('/members/accept', { method: 'POST', body: { token } })

import { BrowserRouter, generatePath, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import RequireAuth from '@/components/RequireAuth'
import RequireOperator from '@/components/RequireOperator'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import Account from '@/pages/Account'
import AdminAudit from '@/pages/AdminAudit'
import AdminWorkspace from '@/pages/AdminWorkspace'
import AdminWorkspaces from '@/pages/AdminWorkspaces'
import Analytics from '@/pages/Analytics'
import ApiTokens from '@/pages/ApiTokens'
import CheckInbox from '@/pages/CheckInbox'
import DeliveryDetail from '@/pages/DeliveryDetail'
import EndpointInspector from '@/pages/EndpointInspector'
import Endpoints from '@/pages/Endpoints'
import EventDetail from '@/pages/EventDetail'
import ForgotPassword from '@/pages/ForgotPassword'
import Invite from '@/pages/Invite'
import Landing from '@/pages/Landing'
import Login from '@/pages/Login'
import Members from '@/pages/Members'
import NotFound from '@/pages/NotFound'
import Register from '@/pages/Register'
import ResetPassword from '@/pages/ResetPassword'
import Usage from '@/pages/Usage'
import Verify from '@/pages/Verify'

function LegacyRedirect({ to }) {
  return <Navigate to={generatePath(to, useParams())} replace />
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/register" element={<Register />} />
            <Route path="/check-inbox" element={<CheckInbox />} />
            <Route path="/verify" element={<Verify />} />
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/invite" element={<Invite />} />
            <Route path="/endpoints" element={<LegacyRedirect to="/app/endpoints" />} />
            <Route path="/endpoints/:id" element={<LegacyRedirect to="/app/endpoints/:id" />} />
            <Route path="/events/:id" element={<LegacyRedirect to="/app/events/:id" />} />
            <Route path="/app" element={<RequireAuth />}>
              <Route index element={<Navigate to="endpoints" replace />} />
              <Route path="endpoints" element={<Endpoints />} />
              <Route path="endpoints/:id" element={<EndpointInspector />} />
              <Route path="events/:id" element={<EventDetail />} />
              <Route path="deliveries/:id" element={<DeliveryDetail />} />
              <Route path="usage" element={<Usage />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="settings/tokens" element={<ApiTokens />} />
              <Route path="settings/members" element={<Members />} />
              <Route path="settings/account" element={<Account />} />
              <Route path="admin" element={<RequireOperator />}>
                <Route index element={<AdminWorkspaces />} />
                <Route path="workspaces/:id" element={<AdminWorkspace />} />
                <Route path="audit" element={<AdminAudit />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        <Toaster />
      </TooltipProvider>
    </MotionConfig>
  )
}

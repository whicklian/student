import { useCallback, useEffect, useState } from 'react'
import { api } from './api/client'
import { Layout, type NavTab } from './components/Layout'
import { resolvePortalFromPath } from './config/portals'
import { useRealtimeEvents } from './hooks/useRealtimeEvents'
import { DashboardPage } from './pages/DashboardPage'
import { DocumentsPage } from './pages/DocumentsPage'
import { ExamsPage } from './pages/ExamsPage'
import { FinancePage } from './pages/FinancePage'
import { GraduationPage } from './pages/GraduationPage'
import { InstitutionalPage } from './pages/InstitutionalPage'
import { LoginPage, type PortalSession } from './pages/LoginPage'
import { ProgressionPage } from './pages/ProgressionPage'
import { RegistrationPage } from './pages/RegistrationPage'
import { StudentsPage } from './pages/StudentsPage'
import { DeanWorkspace } from './portals/DeanWorkspace'
import { LecturerWorkspace } from './portals/LecturerWorkspace'
import { RegistrarWorkspace } from './portals/RegistrarWorkspace'
import { StudentWorkspace } from './portals/StudentWorkspace'

export function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname)
  const portal = resolvePortalFromPath(pathname)

  const [session, setSession] = useState<PortalSession | null>(null)
  const [activeTab, setActiveTab] = useState<NavTab>(portal.defaultTab)
  const [seeding, setSeeding] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null)

  useEffect(() => {
    const onPopState = () => {
      const nextPath = window.location.pathname
      setPathname(nextPath)
      setSession(null)
      setActiveTab(resolvePortalFromPath(nextPath).defaultTab)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const notify = useCallback((type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message })
  }, [])

  const { events, connected } = useRealtimeEvents(() => {
    setRefreshKey((k) => k + 1)
  })

  const handleSeedMmust = async () => {
    setSeeding(true)
    try {
      const res = await api.seedMmust()
      notify(
        'success',
        res.already_seeded
          ? 'MMUST institutional data is already loaded and ready!'
          : 'MMUST Schools, Departments, BCS Programme, Courses & Sample Student seeded!',
      )
      setRefreshKey((k) => k + 1)
    } catch (err: any) {
      notify('error', err.message || 'Failed to seed MMUST data')
    } finally {
      setSeeding(false)
    }
  }

  if (!session) {
    return (
      <LoginPage
        portal={portal}
        onLogin={(s) => {
          setSession(s)
          setActiveTab(portal.defaultTab)
        }}
        onSeedMmust={handleSeedMmust}
      />
    )
  }

  return (
    <Layout
      session={session}
      allowedTabs={portal.allowedTabs}
      portalTitle={portal.title}
      onLogout={() => setSession(null)}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      connected={connected}
      onSeedMmust={handleSeedMmust}
      seeding={seeding}
      toast={toast}
      onClearToast={() => setToast(null)}
    >
      {/* Dedicated Role-Specific Workspaces */}
      {session.role === 'STUDENT' && (
        <StudentWorkspace
          activeTab={activeTab}
          studentRegNo={session.username}
          notify={notify}
          refreshKey={refreshKey}
        />
      )}

      {session.role === 'LECTURER' && (
        <LecturerWorkspace activeTab={activeTab} notify={notify} refreshKey={refreshKey} />
      )}

      {session.role === 'DEAN' && (
        <DeanWorkspace activeTab={activeTab} notify={notify} refreshKey={refreshKey} />
      )}

      {session.role === 'REGISTRAR' && (
        <RegistrarWorkspace
          activeTab={activeTab}
          events={events}
          onNavigate={setActiveTab}
          notify={notify}
          refreshKey={refreshKey}
        />
      )}

      {session.role === 'FINANCE' && (
        <>
          {activeTab === 'finance' && <FinancePage notify={notify} refreshKey={refreshKey} />}
          {activeTab === 'graduation' && <GraduationPage notify={notify} refreshKey={refreshKey} />}
        </>
      )}

      {session.role === 'ADMIN' && (
        <>
          {activeTab === 'dashboard' && <DashboardPage events={events} onNavigate={setActiveTab} refreshKey={refreshKey} />}
          {activeTab === 'institutional' && <InstitutionalPage notify={notify} refreshKey={refreshKey} />}
          {activeTab === 'students' && <StudentsPage notify={notify} refreshKey={refreshKey} />}
          {activeTab === 'registration' && <RegistrationPage notify={notify} refreshKey={refreshKey} />}
          {activeTab === 'exams' && <ExamsPage notify={notify} refreshKey={refreshKey} />}
          {activeTab === 'progression' && <ProgressionPage notify={notify} refreshKey={refreshKey} />}
          {activeTab === 'documents' && <DocumentsPage notify={notify} refreshKey={refreshKey} />}
          {activeTab === 'finance' && <FinancePage notify={notify} refreshKey={refreshKey} />}
          {activeTab === 'graduation' && <GraduationPage notify={notify} refreshKey={refreshKey} />}
        </>
      )}
    </Layout>
  )
}

export default App

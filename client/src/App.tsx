import { useCallback, useState } from 'react'
import { api } from './api/client'
import { Layout, type NavTab } from './components/Layout'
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

export function App() {
  const [session, setSession] = useState<PortalSession | null>(null)
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard')
  const [seeding, setSeeding] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null)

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
        onLogin={(s) => {
          setSession(s)
          if (s.role === 'STUDENT') setActiveTab('registration')
          else if (s.role === 'FINANCE') setActiveTab('finance')
          else if (s.role === 'DEAN') setActiveTab('exams')
          else setActiveTab('dashboard')
        }}
        onSeedMmust={handleSeedMmust}
      />
    )
  }

  return (
    <Layout
      session={session}
      onLogout={() => setSession(null)}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      connected={connected}
      onSeedMmust={handleSeedMmust}
      seeding={seeding}
      toast={toast}
      onClearToast={() => setToast(null)}
    >
      {activeTab === 'dashboard' && (
        <DashboardPage events={events} onNavigate={setActiveTab} refreshKey={refreshKey} />
      )}
      {activeTab === 'institutional' && <InstitutionalPage notify={notify} refreshKey={refreshKey} />}
      {activeTab === 'students' && <StudentsPage notify={notify} refreshKey={refreshKey} />}
      {activeTab === 'registration' && <RegistrationPage notify={notify} refreshKey={refreshKey} />}
      {activeTab === 'exams' && <ExamsPage notify={notify} refreshKey={refreshKey} />}
      {activeTab === 'progression' && <ProgressionPage notify={notify} refreshKey={refreshKey} />}
      {activeTab === 'documents' && <DocumentsPage notify={notify} refreshKey={refreshKey} />}
      {activeTab === 'finance' && <FinancePage notify={notify} refreshKey={refreshKey} />}
      {activeTab === 'graduation' && <GraduationPage notify={notify} refreshKey={refreshKey} />}
    </Layout>
  )
}

export default App

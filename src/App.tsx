import { useCallback, useState } from 'react'
import AdminPanel from './components/AdminPanel'
import FortuneCookie from './components/FortuneCookie'
import UploadZone from './components/UploadZone'
import { deleteScreenshot } from './lib/supabase'
import './App.css'

export default function App() {
  const [refreshTrigger, setRefreshTrigger] = useState(0)
  const [isAdminMode, setIsAdminMode] = useState(false)
  const [adminPassword, setAdminPassword] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const showError = useCallback((message: string) => {
    setToast(message)
    setTimeout(() => setToast(null), 4000)
  }, [])

  const handleUploadSuccess = useCallback(() => {
    setRefreshTrigger((count) => count + 1)
  }, [])

  const handleUnlock = useCallback((password: string) => {
    setAdminPassword(password)
    setIsAdminMode(true)
  }, [])

  const handleLock = useCallback(() => {
    setAdminPassword(null)
    setIsAdminMode(false)
  }, [])

  const handleDelete = useCallback(
    async (id: string): Promise<boolean> => {
      if (!adminPassword) return false

      const result = await deleteScreenshot(id, adminPassword)

      if ('error' in result) {
        showError(result.error)
        if (result.error === 'Unauthorized') {
          handleLock()
        }
        return false
      }

      setRefreshTrigger((count) => count + 1)
      return true
    },
    [adminPassword, handleLock, showError],
  )

  return (
    <div className="app">
      <AdminPanel
        isAdminMode={isAdminMode}
        onUnlock={handleUnlock}
        onLock={handleLock}
      />

      {toast && (
        <div className="toast toast--error" role="alert">
          {toast}
        </div>
      )}

      <main className="app-main">
        <FortuneCookie
          refreshTrigger={refreshTrigger}
          isAdminMode={isAdminMode}
          adminPassword={adminPassword}
          onDelete={handleDelete}
        />
        <UploadZone
          onUploadSuccess={handleUploadSuccess}
          onError={showError}
        />
      </main>
    </div>
  )
}

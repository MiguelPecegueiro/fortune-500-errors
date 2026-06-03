import { useState } from 'react'

interface AdminPanelProps {
  isAdminMode: boolean
  onUnlock: (password: string) => void
  onLock: () => void
}

export default function AdminPanel({
  isAdminMode,
  onUnlock,
  onLock,
}: AdminPanelProps) {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()

    if (!password.trim()) {
      setError('Enter the admin password.')
      return
    }

    onUnlock(password)
    setOpen(false)
    setPassword('')
    setError('')
  }

  const handleClose = () => {
    setOpen(false)
    setPassword('')
    setError('')
  }

  return (
    <>
      <button
        type="button"
        className={`admin-gear${isAdminMode ? ' admin-gear--active' : ''}`}
        onClick={() => {
          if (isAdminMode) {
            onLock()
          } else {
            setOpen(true)
          }
        }}
        aria-label={isAdminMode ? 'Lock admin mode' : 'Unlock admin mode'}
        title={isAdminMode ? 'Lock admin mode' : 'Admin settings'}
      >
        ⚙
      </button>

      {open && (
        <div className="admin-modal-overlay" onClick={handleClose}>
          <div
            className="admin-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-labelledby="admin-modal-title"
          >
            <h2 id="admin-modal-title">Admin access</h2>
            <p className="admin-modal__hint">
              Enter the admin password to unlock delete controls.
            </p>
            <form onSubmit={handleSubmit}>
              <input
                type="password"
                className="admin-modal__input"
                placeholder="Admin password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  setError('')
                }}
                autoFocus
              />
              {error && <p className="admin-modal__error">{error}</p>}
              <div className="admin-modal__actions">
                <button type="button" onClick={handleClose}>
                  Cancel
                </button>
                <button type="submit" className="admin-modal__submit">
                  Unlock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

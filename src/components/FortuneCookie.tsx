import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Screenshot } from '../types'

type CookieState = 'idle' | 'cracking' | 'revealed'

interface FortuneCookieProps {
  refreshTrigger: number
  isAdminMode: boolean
  adminPassword: string | null
  onDelete: (id: string) => Promise<boolean>
}

function CookieWhole({ disabled }: { disabled: boolean }) {
  return (
    <svg
      className={`cookie-whole${disabled ? ' cookie-whole--disabled' : ''}`}
      viewBox="0 0 120 120"
      width="120"
      height="120"
      aria-hidden="true"
    >
      <ellipse cx="60" cy="62" rx="52" ry="48" fill="#d4a056" />
      <ellipse cx="60" cy="58" rx="48" ry="44" fill="#e8b86d" />
      <path
        d="M 30 58 Q 60 52 90 58"
        stroke="#c4924a"
        strokeWidth="2"
        fill="none"
        opacity="0.6"
      />
      <path
        d="M 35 68 Q 60 72 85 68"
        stroke="#c4924a"
        strokeWidth="1.5"
        fill="none"
        opacity="0.4"
      />
      {disabled && (
        <text
          x="60"
          y="68"
          textAnchor="middle"
          fontSize="28"
          fill="#999"
          fontWeight="bold"
        >
          ?
        </text>
      )}
    </svg>
  )
}

function CookieCracked({ cracking }: { cracking: boolean }) {
  return (
    <div
      className={`cookie-cracked${cracking ? ' cookie-cracked--animating' : ' cookie-cracked--open'}`}
    >
      <svg
        className="cookie-half cookie-half--top"
        viewBox="0 0 120 60"
        width="120"
        height="60"
        aria-hidden="true"
      >
        <path d="M 8 55 Q 60 5 112 55 L 112 60 L 8 60 Z" fill="#e8b86d" />
        <path
          d="M 20 52 Q 60 48 100 52"
          stroke="#c4924a"
          strokeWidth="1.5"
          fill="none"
          opacity="0.5"
        />
      </svg>
      <svg
        className="cookie-half cookie-half--bottom"
        viewBox="0 0 120 60"
        width="120"
        height="60"
        aria-hidden="true"
      >
        <path d="M 8 0 L 112 0 L 112 5 Q 60 55 8 5 Z" fill="#d4a056" />
        <path
          d="M 20 8 Q 60 12 100 8"
          stroke="#c4924a"
          strokeWidth="1.5"
          fill="none"
          opacity="0.5"
        />
      </svg>
    </div>
  )
}

export default function FortuneCookie({
  refreshTrigger,
  isAdminMode,
  adminPassword,
  onDelete,
}: FortuneCookieProps) {
  const [state, setState] = useState<CookieState>('idle')
  const [screenshots, setScreenshots] = useState<Screenshot[]>([])
  const [selected, setSelected] = useState<Screenshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function fetchScreenshots() {
      setLoading(true)
      const { data, error } = await supabase.from('screenshots').select('*')

      if (!cancelled) {
        if (error) {
          setScreenshots([])
        } else {
          setScreenshots(data ?? [])
        }
        setLoading(false)
      }
    }

    void fetchScreenshots()

    return () => {
      cancelled = true
    }
  }, [refreshTrigger])

  const isEmpty = !loading && screenshots.length === 0

  const handleCookieClick = () => {
    if (isEmpty || loading) return

    if (state === 'cracking') return

    if (state === 'revealed') {
      setState('idle')
      setSelected(null)
      return
    }

    const random =
      screenshots[Math.floor(Math.random() * screenshots.length)]
    setSelected(random)
    setState('cracking')

    setTimeout(() => {
      setState('revealed')
    }, 400)
  }

  const handleDelete = async () => {
    if (!selected || !isAdminMode || !adminPassword || deleting) return

    setDeleting(true)
    try {
      const deleted = await onDelete(selected.id)
      if (deleted) {
        setState('idle')
        setSelected(null)
      }
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="fortune-section">
      <button
        type="button"
        className={`fortune-cookie${isEmpty ? ' fortune-cookie--empty' : ''}`}
        onClick={handleCookieClick}
        disabled={isEmpty || loading}
        aria-label={
          isEmpty
            ? 'No screenshots yet'
            : state === 'revealed'
              ? 'Reset cookie'
              : 'Open fortune cookie'
        }
      >
        {state === 'idle' || isEmpty ? (
          <CookieWhole disabled={isEmpty} />
        ) : (
          <CookieCracked cracking={state === 'cracking'} />
        )}
      </button>

      <p className="fortune-tagline">
        {isEmpty
          ? 'Upload the first screenshot!'
          : state === 'revealed'
            ? 'Click the cookie for another fortune'
            : 'Click to open your fate'}
      </p>

      {state === 'revealed' && selected && (
        <div className="fortune-reveal">
          <img
            className="fortune-reveal__image"
            src={selected.public_url}
            alt={selected.caption ?? 'Screenshot fortune'}
          />
          {selected.caption && (
            <p className="fortune-reveal__caption">{selected.caption}</p>
          )}
          {isAdminMode && (
            <button
              type="button"
              className="fortune-reveal__delete"
              onClick={() => void handleDelete()}
              disabled={deleting}
            >
              {deleting ? 'Deleting…' : 'Delete screenshot'}
            </button>
          )}
        </div>
      )}
    </section>
  )
}

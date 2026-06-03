import { useCallback, useRef, useState } from 'react'
import {
  ALLOWED_MIME_TYPES,
  BUCKET_NAME,
  buildPublicUrl,
  buildStoragePath,
  MAX_FILE_SIZE,
  supabase,
} from '../lib/supabase'

type UploadState = 'idle' | 'uploading' | 'success' | 'error'

interface UploadZoneProps {
  onUploadSuccess: () => void
  onError: (message: string) => void
}

function validateFile(file: File): string | null {
  if (
    !ALLOWED_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_MIME_TYPES)[number],
    )
  ) {
    return 'Only PNG, JPG, WebP, and GIF images are allowed.'
  }

  if (file.size > MAX_FILE_SIZE) {
    return 'File must be 5 MB or smaller.'
  }

  return null
}

export default function UploadZone({
  onUploadSuccess,
  onError,
}: UploadZoneProps) {
  const [caption, setCaption] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [uploadState, setUploadState] = useState<UploadState>('idle')
  const [successFilename, setSuccessFilename] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const resetSuccess = useCallback(() => {
    setUploadState('idle')
    setSuccessFilename('')
    setCaption('')
  }, [])

  const uploadFile = useCallback(
    async (file: File) => {
      const validationError = validateFile(file)
      if (validationError) {
        setUploadState('error')
        onError(validationError)
        setTimeout(() => setUploadState('idle'), 2000)
        return
      }

      setUploadState('uploading')

      const storagePath = buildStoragePath(file)
      const publicUrl = buildPublicUrl(storagePath)

      const { error: storageError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(storagePath, file, {
          contentType: file.type,
          upsert: false,
        })

      if (storageError) {
        setUploadState('error')
        onError(storageError.message)
        setTimeout(() => setUploadState('idle'), 2000)
        return
      }

      const { error: insertError } = await supabase.from('screenshots').insert({
        storage_path: storagePath,
        public_url: publicUrl,
        caption: caption.trim() || null,
      })

      if (insertError) {
        await supabase.storage.from(BUCKET_NAME).remove([storagePath])
        setUploadState('error')
        onError(insertError.message)
        setTimeout(() => setUploadState('idle'), 2000)
        return
      }

      setSuccessFilename(file.name)
      setUploadState('success')
      onUploadSuccess()
      setTimeout(resetSuccess, 2000)
    },
    [caption, onError, onUploadSuccess, resetSuccess],
  )

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()
      setDragOver(false)

      const file = event.dataTransfer.files[0]
      if (file) {
        void uploadFile(file)
      }
    },
    [uploadFile],
  )

  const handleFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      if (file) {
        void uploadFile(file)
      }
      event.target.value = ''
    },
    [uploadFile],
  )

  const zoneClass = [
    'upload-zone',
    dragOver ? 'upload-zone--drag-over' : '',
    uploadState === 'success' ? 'upload-zone--success' : '',
    uploadState === 'error' ? 'upload-zone--error' : '',
    uploadState === 'uploading' ? 'upload-zone--uploading' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="upload-section">
      <div
        className={zoneClass}
        onDragOver={(event) => {
          event.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            fileInputRef.current?.click()
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept={ALLOWED_MIME_TYPES.join(',')}
          onChange={handleFileChange}
          hidden
        />

        {uploadState === 'success' ? (
          <div className="upload-zone__success">
            <span className="upload-zone__checkmark">✓</span>
            <span>{successFilename}</span>
          </div>
        ) : uploadState === 'uploading' ? (
          <p>Uploading…</p>
        ) : (
          <>
            <p className="upload-zone__prompt">Drop screenshot here</p>
            <p className="upload-zone__hint">or click to browse · PNG, JPG, WebP, GIF · max 5 MB</p>
          </>
        )}
      </div>

      {uploadState !== 'success' && uploadState !== 'uploading' && (
        <input
          type="text"
          className="upload-caption"
          placeholder="Optional caption"
          value={caption}
          onChange={(event) => setCaption(event.target.value)}
          onClick={(event) => event.stopPropagation()}
          maxLength={200}
        />
      )}
    </div>
  )
}

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export const BUCKET_NAME = 'screenshots'

export const ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const

export const MAX_FILE_SIZE = 5_242_880

export function buildStoragePath(file: File): string {
  const year = new Date().getFullYear()
  const month = String(new Date().getMonth() + 1).padStart(2, '0')
  const ext = file.type.split('/')[1]
  const uuid = crypto.randomUUID()
  return `${year}/${month}/${uuid}.${ext}`
}

export function buildPublicUrl(storagePath: string): string {
  return `${supabaseUrl}/storage/v1/object/public/${BUCKET_NAME}/${storagePath}`
}

export async function deleteScreenshot(
  id: string,
  password: string,
): Promise<{ success: true } | { error: string }> {
  const response = await fetch(
    `${supabaseUrl}/functions/v1/delete-screenshot`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
      body: JSON.stringify({ id, password }),
    },
  )

  const data = await response.json()

  if (!response.ok) {
    return { error: data.error ?? 'Delete failed' }
  }

  return { success: true }
}

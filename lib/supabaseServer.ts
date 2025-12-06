/**
 * Server-side Supabase client — USE ONLY in server (api routes).
 * It uses SUPABASE_SERVICE_ROLE_KEY from process.env.
 */

import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const service = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

if (!service) {
  // When run locally without service key, server routes that require it should fail gracefully.
  console.warn('SUPABASE_SERVICE_ROLE_KEY is not set on server. /api/backup will fail until provided.')
}

export const supabaseServer = createClient(url, service, { auth: { persistSession: false } })

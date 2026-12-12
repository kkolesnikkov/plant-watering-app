import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://uqgliirtypushjwatzuc.supabase.co'
const SUPABASE_ANON = 'sb_publishable_vIDELXTwCpRFGpAYW1k3qw_Wo4lo9QZ'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON)

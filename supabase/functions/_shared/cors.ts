// Wildcard origin is intentional: these functions are called from a mobile app
// (no Origin header) and are protected by Supabase anon-key auth, not by CORS.
export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}

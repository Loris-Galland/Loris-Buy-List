import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const url = new URL(req.url)
  const itemId = url.searchParams.get('itemId')

  if (!itemId) {
    return new Response(JSON.stringify({ error: 'Missing itemId' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const { data, error } = await supabase
    .from('price_snapshots')
    .select('price, currency, recorded_at')
    .eq('item_id', itemId)
    .order('recorded_at', { ascending: true })
    .limit(30)

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  return new Response(JSON.stringify({ history: data ?? [] }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
})

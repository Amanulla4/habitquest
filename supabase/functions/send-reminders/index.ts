import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

/*
Sends the daily reminders. The database calls this every 5 minutes with
a secret header, and claim_reminders refuses any other caller.
*/

const SITE = 'https://habitquest-dun-sigma.vercel.app'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } },
)

type Reminder = {
  endpoint: string
  p256dh: string
  auth: string
  open_quests: number
  streak: number
  language: string | null
}

function getMessage({ open_quests: open, streak, language }: Reminder) {
  if (language === 'hi') {
    return {
      title: streak > 0
        ? `🔥 ${streak} दिन की स्ट्रीक बचाएँ!`
        : '⚔️ आज का सफ़र बाकी है',
      body: `आज ${open} क्वेस्ट बाकी हैं।`,
    }
  }

  if (language === 'hinglish') {
    return {
      title: streak > 0
        ? `🔥 ${streak} din ki streak bachao!`
        : '⚔️ Aaj ka adventure baaki hai',
      body: `Aaj ${open} quest baaki hain.`,
    }
  }

  return {
    title: streak > 0
      ? `🔥 Keep your ${streak} day streak!`
      : '⚔️ Your adventure is waiting',
    body: open === 1
      ? '1 quest is still open today.'
      : `${open} quests are still open today.`,
  }
}

Deno.serve(async (request) => {
  const { data, error } = await supabase.rpc('claim_reminders', {
    p_secret: request.headers.get('x-cron-secret') ?? '',
  })

  if (error) {
    return new Response('Not allowed', { status: 403 })
  }

  /* The new pair is only kept when there is none yet. */
  const fresh = webpush.generateVAPIDKeys()
  const keys = await supabase
    .rpc('load_push_keys', {
      p_public: fresh.publicKey,
      p_private: fresh.privateKey,
    })
    .single<{ public_key: string; private_key: string }>()

  if (keys.error) {
    console.error('Could not load the push keys', keys.error.message)
    return new Response('Failed', { status: 500 })
  }

  webpush.setVapidDetails(
    SITE,
    keys.data.public_key,
    keys.data.private_key,
  )

  const gone: string[] = []
  let sent = 0

  await Promise.all(
    (data as Reminder[]).map(async (reminder) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: reminder.endpoint,
            keys: { p256dh: reminder.p256dh, auth: reminder.auth },
          },
          JSON.stringify(getMessage(reminder)),
          { TTL: 4 * 60 * 60, timeout: 10000 },
        )
        sent += 1
      } catch (failure) {
        const status = (failure as { statusCode?: number }).statusCode

        /* The player removed the app or blocked notifications. */
        if (status === 404 || status === 410) {
          gone.push(reminder.endpoint)
        } else {
          console.error('Push failed', status ?? String(failure))
        }
      }
    }),
  )

  if (gone.length > 0) {
    await supabase.rpc('forget_push_devices', { p_endpoints: gone })
  }

  return Response.json({ sent, removed: gone.length })
})

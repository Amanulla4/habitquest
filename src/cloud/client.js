/*
=========================================
SUPABASE

Both values are public: they are sent to
every browser. What a player may read or
change is decided in the database, see
supabase/migrations.
=========================================
*/

export const SUPABASE_URL = 'https://sqyuifxqrbnzwnsjbpgo.supabase.co'
const SUPABASE_KEY = 'sb_publishable_PmNWkmqDMMdUM0ckAuoh0g_fQTzTDkh'

const SESSION_KEY = 'habitquest_session'


let clientPromise = null

/* Loaded only when needed, so players without an account never download it. */

export function getClient() {
  clientPromise ??= import('@supabase/supabase-js').then(
    ({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { storageKey: SESSION_KEY },
      })
  )

  /* A failed download can be tried again. */

  clientPromise.catch(() => {
    clientPromise = null
  })

  return clientPromise
}


/* Signed in before, or just coming back from a sign-in page. */

export function mayHaveSession() {
  try {
    return (
      Boolean(localStorage.getItem(SESSION_KEY)) ||
      /[#&?](access_token|error_description|code)=/.test(
        window.location.href
      )
    )
  } catch {
    return false
  }
}


/* Google sign-in appears once it is switched on in Supabase. */

export async function hasGoogleSignIn() {
  try {
    const response = await fetch(SUPABASE_URL + '/auth/v1/settings', {
      headers: { apikey: SUPABASE_KEY },
    })

    return Boolean((await response.json()).external?.google)
  } catch {
    return false
  }
}

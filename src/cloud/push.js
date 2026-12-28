/*
=========================================
NOTIFICATIONS ON THIS DEVICE
=========================================
*/

/* iPhones allow notifications only for an app on the Home Screen. */

export function getPushSupport() {
  const isSupported =
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window

  if (isSupported) {
    return Notification.permission === 'denied' ? 'blocked' : 'ready'
  }

  return /iPhone|iPad/.test(navigator.userAgent)
    ? 'needs-install'
    : 'unsupported'
}


function toBytes(base64) {
  const text = atob(base64.replace(/-/g, '+').replace(/_/g, '/'))

  return Uint8Array.from(text, (letter) => letter.charCodeAt(0))
}


async function getSubscription() {
  if (getPushSupport() !== 'ready') {
    return null
  }

  const registration = await navigator.serviceWorker.getRegistration()

  return registration?.pushManager.getSubscription() ?? null
}


export async function isDeviceOn() {
  return (
    Boolean(await getSubscription()) &&
    Notification.permission === 'granted'
  )
}


/* Returns false when the player does not allow notifications. */

export async function turnOnDevice(client) {
  if ((await Notification.requestPermission()) !== 'granted') {
    return false
  }

  const { data: key, error } = await client.rpc('get_push_key')

  if (error || !key) {
    throw error ?? new Error('No push key yet')
  }

  const registration = await navigator.serviceWorker.ready

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: toBytes(key),
  })

  const { endpoint, keys } = subscription.toJSON()

  const saved = await client.rpc('save_push_device', {
    p_endpoint: endpoint,
    p_p256dh: keys.p256dh,
    p_auth: keys.auth,
  })

  if (saved.error) {
    throw saved.error
  }

  return true
}


export async function turnOffDevice(client) {
  const subscription = await getSubscription()

  if (subscription) {
    await client.rpc('remove_push_device', {
      p_endpoint: subscription.endpoint,
    })
    await subscription.unsubscribe()
  }
}

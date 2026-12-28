/*
=========================================
DATE UTILITIES

All day keys use the player's LOCAL date
in YYYY-MM-DD form, so they can be
compared as plain strings.
=========================================
*/

export function getDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return year + '-' + month + '-' + day
}


export function getYesterdayKey(now = new Date()) {
  const yesterday = new Date(now)

  yesterday.setDate(yesterday.getDate() - 1)

  return getDateKey(yesterday)
}


export function addDays(dateKey, amount) {
  const date = new Date(dateKey + 'T00:00:00')

  date.setDate(date.getDate() + amount)

  return getDateKey(date)
}


/*
Monday of the week that contains the
given day key.
*/

export function getWeekStartKey(dateKey) {
  const date = new Date(dateKey + 'T00:00:00')
  const daysSinceMonday = (date.getDay() + 6) % 7

  date.setDate(date.getDate() - daysSinceMonday)

  return getDateKey(date)
}

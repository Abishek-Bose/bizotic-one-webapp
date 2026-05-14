// Pusher channel-name helpers. Pure strings, no SDK imports — safe to
// import from both server code (src/lib/pusher.js) and client components
// (src/lib/pusherClient.js) without pulling either SDK into the wrong bundle.
//
// Pusher requires the 'presence-' and 'private-' prefixes for the
// authenticated channel types — don't rename without keeping the prefix.

export const TEAM_PRESENCE_CHANNEL = 'presence-team'

export function userNotificationChannel(userId) {
  return `private-notifications-${userId}`
}

// Event names — kept here so client listeners and server triggers agree.
export const EVENT_NEW_NOTIFICATION = 'new-notification'

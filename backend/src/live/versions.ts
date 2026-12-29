import { sendSnapshot } from '../live.js'
import type { Member } from '../storage/rooms.js'
import { restoreVersion, saveVersion, type Version } from '../storage/versions.js'
import { endPlay } from './global.js'
import { saveBpmNow } from './notes.js'
import { broadcast, liveRooms, savesDone } from './state.js'

// Everything that was changed up to now is in the database after this.
async function settle(roomId: string) {
  await Promise.all([saveBpmNow(roomId, liveRooms.get(roomId)?.bpm), savesDone()])
}

export async function saveRoomVersion(roomId: string, user: Member, name: string) {
  await settle(roomId)
  return saveVersion(roomId, user.id, name)
}

// Restoring replaces the whole beat, so everyone gets the whole room again, as on connecting.
// Until then nobody can change anything: those changes would end up half in the old, half in the new beat.
// Returns false if someone else is restoring right now.
export async function restoreRoomVersion(roomId: string, user: Member, version: Version) {
  const before = liveRooms.get(roomId)
  if (before?.restoring) return false
  if (before) before.restoring = true
  let restored = false
  try {
    await settle(roomId)
    restored = await restoreVersion(roomId, version.id, user.id)
    return restored
  }
  finally {
    // Also after a failure: whoever changed something in the meantime has to be set right.
    const room = liveRooms.get(roomId)
    if (room) {
      if (restored) {
        endPlay(room)
        for (const known of [room.tracks, room.patterns, room.cells, room.clips]) known.clear()
        room.bpm = undefined
      }
      const sent = await Promise.allSettled([...room.connections].map(([socket, connection]) => sendSnapshot(room, socket, connection)))
      for (const result of sent) if (result.status === 'rejected') console.error('Snapshot failed:', result.reason)
      if (restored) broadcast(room, null, { type: 'restored', name: version.automatic ? null : version.name, userId: user.id })
    }
    if (before) before.restoring = false
  }
}

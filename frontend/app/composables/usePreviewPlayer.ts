import { loadPiano } from '~/audio/instruments'
import { playHit, toHit } from '~/audio/mixer'
import { createScheduler } from '~/audio/scheduler'
import type { VersionContent } from '~/types/room'

// Listening to a beat that is not in the room: a saved version, or a style before the room exists.
// Only for me. It has an audio context of its own, so the transport and the playheads of the room
// know nothing about it.
let ctx: AudioContext | undefined
let scheduler: ReturnType<typeof createScheduler> | undefined

export function usePreviewPlayer() {
  const transport = useTransport()
  // The id of the version or style that plays, or null.
  const playing = useState<string | null>('playingPreview', () => null)
  // It has been started, but its sounds are still on their way.
  const loading = useState('loadingPreview', () => false)

  // Closing the context cuts off long notes at once, so two styles never sound into each other.
  function stop() {
    scheduler?.stop()
    ctx?.close()
    ctx = undefined
    playing.value = null
    loading.value = false
  }

  async function play(id: string, content: VersionContent) {
    stop()
    transport.stop()
    playing.value = id
    loading.value = true
    const audio = ctx = new AudioContext()
    await Promise.all([
      audio.resume(),
      content.tracks.some(track => track.sound === 'piano') && loadPiano(),
      loadSampleSounds(content.tracks.map(track => track.sound)),
    ])
    // Stopped, or another one started, while it was loading.
    if (ctx !== audio) return
    loading.value = false
    const eventsAt = versionSong(content)
    scheduler = createScheduler(audio, (event, time) => playHit(audio, time, toHit(event, 60 / content.bpm / 4)), () => ({ bpm: content.bpm, eventsAt }))
    scheduler.start()
  }

  return { playing: readonly(playing), loading: readonly(loading), play, stop }
}

import { loadPiano } from '~/audio/instruments'
import { playHit, toHit } from '~/audio/mixer'
import { stopSamples } from '~/audio/samples'
import { createScheduler } from '~/audio/scheduler'
import type { VersionContent } from '~/types/room'

// Listening to a saved version, only for me and without changing the room. It has an audio context
// of its own, so the transport and the playheads of the room know nothing about it.
let ctx: AudioContext | undefined
let scheduler: ReturnType<typeof createScheduler> | undefined

export function useVersionPlayer() {
  const transport = useTransport()
  // The id of the version that plays, or null.
  const playing = useState<string | null>('playingVersion', () => null)

  function stop() {
    scheduler?.stop()
    if (ctx) stopSamples(ctx)
    playing.value = null
  }

  async function play(id: string, content: VersionContent) {
    stop()
    transport.stop()
    playing.value = id
    const audio = ctx ??= new AudioContext()
    await Promise.all([audio.resume(), content.tracks.some(track => track.sound === 'piano') && loadPiano()])
    // Stopped, or another one started, while it was loading.
    if (playing.value !== id) return
    const eventsAt = versionSong(content)
    scheduler = createScheduler(audio, (event, time) => playHit(audio, time, toHit(event, 60 / content.bpm / 4)), () => ({ bpm: content.bpm, eventsAt }))
    scheduler.start()
  }

  return { playing: readonly(playing), play, stop }
}

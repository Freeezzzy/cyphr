import type { GlobalPlay, LiveMessage, Proposal } from '~/types/live'

// Playing for everyone, by silent majority: someone proposes, and unless most of the others
// object within the countdown, the server sets a common start a moment ahead and every browser
// plays from there. Stopping needs no vote. Listening along is personal: anyone can step out.
const NOTICE_TIME = 4000

let noticeTimer: ReturnType<typeof setTimeout> | undefined
// Until the first clock answer arrives, the start time cannot be translated yet.
let synced = false

export function useTogether() {
  const proposal = useState<Proposal | null>('proposal', () => null)
  const global = useState<GlobalPlay | null>('globalPlay', () => null)
  const listening = useState('listening', () => true)
  // A short line about what just happened, e.g. that a proposal was rejected.
  const notice = useState('togetherNotice', () => '')
  const { send } = useLive()
  const { room } = useRoom()
  const { user } = useAuth()
  const clock = useClock()
  const transport = useTransport()

  function nameOf(userId: string) {
    return room.value?.members.find(member => member.id === userId)?.name ?? 'Jemand'
  }

  // "Du hast …" for me, "Anna Berg hat …" for anyone else.
  function whoHas(userId: string) {
    return userId === user.value?.id ? 'Du hast' : `${nameOf(userId)} hat`
  }

  function tell(text: string) {
    notice.value = text
    clearTimeout(noticeTimer)
    noticeTimer = setTimeout(() => (notice.value = ''), NOTICE_TIME)
  }

  // Brings what this browser plays in line with the play for everyone.
  function align() {
    if (global.value && listening.value) {
      if (synced && transport.following.value !== global.value.startAt) transport.follow(global.value)
    }
    else if (transport.following.value !== null) transport.stop()
  }

  function receive(message: LiveMessage) {
    switch (message.type) {
      case 'snapshot':
        proposal.value = message.proposal
        global.value = message.global
        synced = false
        clock.start()
        return align()
      case 'restored': return tell(`${whoHas(message.userId)} ${message.name ? `„${message.name}“` : 'einen früheren Beat'} zurückgeholt.`)
      case 'time':
        clock.receive(message.sent, message.server)
        synced = true
        return align()
      case 'proposal':
        if (message.outcome === 'rejected') tell('Abgelehnt – die Mehrheit will gerade nicht.')
        if (message.outcome === 'cancelled' && proposal.value) tell(`${whoHas(proposal.value.userId)} den Vorschlag zurückgezogen.`)
        proposal.value = message.proposal
        return
      case 'global':
        global.value = message.play
        if (!message.play) {
          listening.value = true
          if (message.userId) tell(`${whoHas(message.userId)} für alle gestoppt.`)
        }
        return align()
    }
  }

  function setListening(on: boolean) {
    listening.value = on
    align()
  }

  function leave() {
    clock.stop()
    proposal.value = null
    global.value = null
    listening.value = true
  }

  return {
    proposal: readonly(proposal),
    global: readonly(global),
    listening: readonly(listening),
    notice: readonly(notice),
    nameOf,
    receive,
    setListening,
    leave,
    // What I would play for myself: the pattern I am working on, or the song.
    propose: () => send({ type: 'propose-play', play: transport.play() }),
    cancel: () => send({ type: 'cancel-proposal' }),
    object: (proposalId: string) => send({ type: 'object', proposalId }),
    stopGlobal: () => send({ type: 'stop-global' }),
  }
}

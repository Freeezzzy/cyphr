<script setup lang="ts">
import { sampleStatus } from '~/audio/samples'

// Choosing a sound: the stock drums, the recorded ones, the sounds uploaded to this room, or a new upload.
// Choosing one plays it once, so nobody has to choose blind.
const selected = defineModel<string>({ required: true })
const { sounds } = useSounds()
const { room } = useRoom()
const { user } = useAuth()
const { audition } = useTransport()

function uploader(ownerId?: string) {
  if (ownerId && ownerId === user.value?.id) return 'dir'
  return room.value?.members.find(member => member.id === ownerId)?.name
}

function choose(id: string) {
  selected.value = id
  if (sampleStatus.get(id) !== 'loading') audition(id)
}

const RECORDED = [{ label: 'Rock-Schlagzeug', items: ROCK_KIT }, { label: 'Club-Drums', items: CLUB_DRUMS }]
const CARD = 'flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-sm border px-3 py-2 text-sm has-checked:border-text has-checked:bg-raised has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-text hover:bg-raised'
</script>

<template>
  <fieldset class="flex flex-col gap-3">
    <legend class="mb-2 text-sm text-text-muted">
      Sound
    </legend>
    <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <label v-for="sound in STOCK_SOUNDS" :key="sound.id" :class="CARD">
        <input type="radio" name="sound" :value="sound.id" :checked="selected === sound.id" class="sr-only" @change="choose(sound.id)">
        {{ sound.name }}
      </label>
    </div>
    <template v-for="group in RECORDED" :key="group.label">
      <p class="text-sm text-text-muted">
        {{ group.label }}
      </p>
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <label v-for="sound in group.items" :key="sound.id" :class="CARD">
          <input type="radio" name="sound" :value="sound.id" :checked="selected === sound.id" class="sr-only" @change="choose(sound.id)">
          {{ sound.name }}
        </label>
      </div>
    </template>
    <template v-if="sounds.length">
      <p class="text-sm text-text-muted">
        Hochgeladen in diesem Raum
      </p>
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label v-for="sound in sounds" :key="sound.id" :class="CARD">
          <input type="radio" name="sound" :value="sound.id" :checked="selected === sound.id" class="sr-only" @change="choose(sound.id)">
          <span class="min-w-0 truncate">{{ sound.name }}</span>
          <span class="shrink-0 text-xs text-text-muted">
            <template v-if="sampleStatus.get(sound.id) === 'loading'">lädt …</template>
            <template v-else-if="sampleStatus.get(sound.id) === 'failed'">nicht ladbar</template>
            <template v-else-if="uploader(sound.ownerId)">von {{ uploader(sound.ownerId) }}</template>
          </span>
        </label>
      </div>
    </template>
    <SoundUpload @uploaded="choose" />
  </fieldset>
</template>

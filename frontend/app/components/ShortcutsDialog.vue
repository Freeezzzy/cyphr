<script setup lang="ts">
// Hilfe → Gesten und Tastenkürzel: every key and gesture of the room at a glance (the list is utils/shortcuts.ts).
// A native <dialog>, like the track dialog: focus stays inside, Escape closes it.
const open = useState('shortcutsOpen', () => false)
const dialog = ref<HTMLDialogElement>()
const { coarse } = useWindows()
const groups = computed(() => coarse.value ? [...GESTURES, ...SHORTCUTS] : [...SHORTCUTS, ...GESTURES])

watch(open, now => now ? dialog.value?.showModal() : dialog.value?.close())
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="shortcuts-title"
    class="m-auto max-h-[min(90dvh,48rem)] w-[min(100vw-2rem,56rem)] rounded-sm border bg-device p-0 text-text shadow-edge backdrop:bg-black/70"
    @close="open = false"
  >
    <div class="flex flex-col gap-6 p-4 sm:p-6">
      <div class="flex items-start justify-between gap-4">
        <h2 id="shortcuts-title" class="font-display pt-1 text-4xl">
          {{ coarse ? 'Gesten und Tasten' : 'Tastenkürzel' }}
        </h2>
        <button class="h-11 rounded-sm px-4 hover:bg-raised" @click="open = false">
          Schließen
        </button>
      </div>
      <div class="grid gap-x-8 gap-y-6 md:grid-cols-2">
        <section v-for="group in groups" :key="group.area" :aria-labelledby="`keys-${group.area}`">
          <h3 :id="`keys-${group.area}`" class="silk mb-2 text-text-muted">
            {{ group.area }}
          </h3>
          <dl class="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-x-4 gap-y-1.5 text-sm">
            <template v-for="[keys, what] in group.items" :key="keys">
              <dt><kbd class="font-mono text-xs text-text">{{ keys }}</kbd></dt>
              <dd class="text-text-muted">{{ what }}</dd>
            </template>
          </dl>
        </section>
      </div>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { onClickOutside } from '@vueuse/core'
import { Check as CheckIcon, Menu as MenuIcon } from '@lucide/vue'
import type { MenuItem } from '~/composables/useMenus'

// The menu bar, as in FL Studio: Datei, Bearbeiten, Hinzufügen, Patterns, Ansicht. Once a menu is open,
// pointing at another opens that one. Keys: ↓ opens, ↑ ↓ move, ← → switch menus, Escape closes.
// Below lg there is no room: one "Menü" button holds all menus, one under the other.
const menus = useMenus()
const { floating: wide } = useWindows()
const bars = computed(() => wide.value
  ? menus.value.map(menu => ({ label: menu.label, groups: [menu] }))
  : [{ label: 'Menü', groups: menus.value }])

const openIndex = ref<number | null>(null)
const root = ref<HTMLElement>()
onClickOutside(root, () => (openIndex.value = null))

const items = () => [...(root.value?.querySelectorAll<HTMLElement>('[data-menu-item]:not(:disabled)') ?? [])]
const tops = () => [...(root.value?.querySelectorAll<HTMLElement>('[data-menu-top]') ?? [])]

async function openAt(index: number, focusFirst = false) {
  openIndex.value = (index + bars.value.length) % bars.value.length
  await nextTick()
  if (focusFirst) items()[0]?.focus()
  else tops()[openIndex.value]?.focus()
}

function close() {
  const index = openIndex.value
  openIndex.value = null
  if (index !== null) tops()[index]?.focus()
}

function run(item: MenuItem) {
  close()
  item.run()
}

function onKey(event: KeyboardEvent) {
  const list = items()
  const at = list.indexOf(document.activeElement as HTMLElement)
  if (event.key === 'Escape' && openIndex.value !== null) close()
  else if (event.key === 'ArrowDown') openIndex.value === null ? openAt(tops().indexOf(document.activeElement as HTMLElement), true) : list[(at + 1) % list.length]?.focus()
  else if (event.key === 'ArrowUp' && openIndex.value !== null) list.at(at - 1)?.focus()
  else if ((event.key === 'ArrowRight' || event.key === 'ArrowLeft') && openIndex.value !== null) openAt(openIndex.value + (event.key === 'ArrowRight' ? 1 : -1), true)
  else return
  event.preventDefault()
}
</script>

<template>
  <div ref="root" role="menubar" aria-label="Menü" class="flex items-center" @keydown="onKey">
    <div v-for="(bar, b) in bars" :key="bar.label" class="relative">
      <button
        data-menu-top
        role="menuitem"
        aria-haspopup="menu"
        :aria-expanded="openIndex === b"
        class="flex h-8 items-center gap-1.5 rounded-sm px-2 text-[13px] text-text-muted hover:bg-raised hover:text-text aria-expanded:bg-raised aria-expanded:text-text pointer-coarse:h-11"
        @click="openIndex === b ? close() : openAt(b)"
        @pointerenter="openIndex !== null && openIndex !== b && openAt(b)"
      >
        <MenuIcon v-if="!wide" class="size-4" aria-hidden="true" />
        <span :class="!wide && 'sr-only'">{{ bar.label }}</span>
      </button>
      <div v-if="openIndex === b" role="menu" :aria-label="bar.label" class="absolute left-0 top-full z-40 mt-1 max-h-[80dvh] min-w-60 overflow-y-auto rounded-sm border bg-panel py-1 shadow-edge">
        <div v-for="group in bar.groups" :key="group.label" role="group" :aria-label="group.label" class="border-line not-first:mt-1 not-first:border-t not-first:pt-1">
          <p v-if="bar.groups.length > 1" class="silk px-3 py-1 text-text-muted" aria-hidden="true">{{ group.label }}</p>
          <button
            v-for="item in group.items"
            :key="item.label"
            data-menu-item
            :role="item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'"
            :aria-checked="item.checked"
            :disabled="item.disabled"
            class="flex h-8 w-full items-center gap-2 px-3 text-left text-sm hover:bg-raised focus-visible:bg-raised disabled:opacity-40 disabled:hover:bg-transparent pointer-coarse:h-11"
            @click="run(item)"
          >
            <CheckIcon class="size-3.5 shrink-0" :class="item.checked ? '' : 'invisible'" aria-hidden="true" />
            <span class="flex-1">{{ item.label }}</span>
            <kbd v-if="item.keys" class="font-mono text-[11px] text-text-muted">{{ item.keys }}</kbd>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

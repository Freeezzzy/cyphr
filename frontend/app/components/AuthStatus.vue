<script setup lang="ts">
import { LogIn as LogInIcon, LogOut as LogOutIcon } from '@lucide/vue'

// Shows who is logged in, or a button to log in. The page loads the user.
const { user, login, logout } = useAuth()
</script>

<template>
  <div v-if="user" class="flex items-center gap-2">
    <span class="hidden text-sm text-text-muted sm:inline">{{ user.name }}</span>
    <button class="flex size-11 items-center justify-center rounded-sm hover:bg-raised" aria-label="Abmelden" @click="logout">
      <LogOutIcon class="size-4" />
    </button>
  </div>
  <button v-else class="flex h-11 items-center gap-2 rounded-sm bg-text px-4 font-medium text-on-text hover:bg-text/85" @click="login()">
    <LogInIcon class="size-4" aria-hidden="true" />
    Mit Google anmelden
  </button>
</template>

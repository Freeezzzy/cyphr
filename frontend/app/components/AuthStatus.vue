<script setup lang="ts">
import { LogIn as LogInIcon, LogOut as LogOutIcon } from '@lucide/vue'

// Shows who is logged in, or a button to log in. The page loads the user.
const { user, login, logout } = useAuth()
</script>

<template>
  <div v-if="user" class="flex items-center gap-3">
    <img v-if="user.avatarUrl" referrerpolicy="no-referrer" :src="user.avatarUrl" alt="" class="size-8 rounded-full">
    <span class="text-sm font-medium">{{ user.name }}</span>
    <Button variant="ghost" size="icon-sm" aria-label="Log out" @click="logout">
      <LogOutIcon />
    </Button>
  </div>
  <Button v-else variant="outline" @click="login">
    <LogInIcon />
    Mit Google anmelden
  </Button>
</template>

<template>
  <aside class="h-full overflow-y-auto overscroll-contain bg-[#E3E1F5] text-[#4A4966]">
    <RouterLink to="/" class="flex h-[72px] items-center px-6 text-base font-bold" @click.prevent="$emit('home')">GTFS-RT Toolbox</RouterLink>
    <hr class="border-t-1 border-[#7977A6]" />
    <nav aria-label="Site navigation" class="flex flex-col items-start gap-4 px-6 py-8 text-base font-bold">
      <RouterLink to="/" class="hover:underline" exact-active-class="underline" @click.prevent="$emit('home')">Home</RouterLink>
      <RouterLink to="/documentation" class="hover:underline" exact-active-class="underline">Documentation</RouterLink>
      <RouterLink to="/about" class="hover:underline" exact-active-class="underline">About</RouterLink>
    </nav>
    <hr class="border-t-2 border-[#7977A6]" />
    <div class="px-6 py-4">
      <h2 class="text-base font-bold">History</h2>
      <ul v-if="recentFiles.length" class="mt-2 space-y-2 text-sm">
        <li v-for="(file, index) in recentFiles" :key="index">
          <button v-if="file.url" type="button"
                  class="block w-full cursor-pointer truncate rounded text-left hover:underline"
                  :title="file.name" @click="$emit('open-history', file)">{{ file.name }}</button>
          <span v-else class="block truncate" :title="file.name">{{ file.name }}</span>
          <span v-if="file.source === 'upload'" class="block text-xs">Uploaded via device</span>
          <span v-else-if="file.source === 'example'" class="block text-xs">Example files</span>
          <time v-if="file.timestampIso" :datetime="file.timestampIso" class="block whitespace-pre text-xs">
            {{ file.timestampIso.slice(0, 10) + '  ' + file.timestampIso.slice(11, 19) + ' UTC' }}
          </time>
          <span v-else class="block text-xs">Feed timestamp unavailable</span>
        </li>
      </ul>
      <p v-else class="mt-2 text-sm">Nothing to show yet</p>
      <p v-if="historyError" role="alert" class="mt-2 text-sm text-red-700">{{ historyError }}</p>
      <p v-if="historyStorageError" role="status" class="mt-2 text-sm">{{ historyStorageError }}</p>
      <button v-if="recentFiles.length" type="button" class="mt-3 rounded border border-[#7977A6] px-2 py-1 text-sm hover:underline"
              @click="$emit('clear-history')">
        Clear history
      </button>
    </div>
    <hr class="border-t-2 border-[#7977A6]" />
    <div class="px-6 py-6">
      <button type="button" class="theme-toggle" aria-label="Dark mode"
              :aria-pressed="theme === 'dark'" @click="$emit('toggle-theme')">
        <component :is="theme === 'dark' ? 'SunIcon' : 'MoonIcon'" class="size-5" aria-hidden="true" />
      </button>
    </div>
  </aside>
</template>

<script>
import { RouterLink } from 'vue-router';
import { MoonIcon, SunIcon } from '@heroicons/vue/24/outline';

export default {
  name: 'SidePanel',
  components: { RouterLink, MoonIcon, SunIcon },
  props: {
    theme: { type: String, required: true },
    recentFiles: { type: Array, required: true },
    historyError: { type: String, default: '' },
    historyStorageError: { type: String, default: '' },
  },
  emits: ['home', 'toggle-theme', 'clear-history', 'open-history'],
}
</script>

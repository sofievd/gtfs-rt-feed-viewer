<template>
  <div class="flex min-h-screen bg-[#F0F0FA] font-sans" :class="{ 'mobile-sidebar-open': sidebarOpen }">
    <div v-if="sidebarOpen" class="fixed inset-0 z-[60] bg-black/30 lg:hidden"
         aria-hidden="true" @click="closeSidebar"></div>
    <div id="site-sidebar" class="fixed top-0 bottom-0 left-0 z-[70] w-3/4 shrink-0 lg:sticky lg:bottom-auto lg:z-auto lg:block lg:h-screen lg:w-[300px]"
         :class="{ hidden: !sidebarOpen }" :role="sidebarOpen ? 'dialog' : null"
         :aria-modal="sidebarOpen ? 'true' : null" :aria-label="sidebarOpen ? 'Site menu' : null"
         @keydown.esc.stop="closeSidebar" @keydown.tab="keepSidebarFocus">
      <button ref="sidebarClose" type="button" aria-label="Close site menu"
              class="absolute top-3 right-2 grid size-11 cursor-pointer place-items-center rounded text-[#4A4966] hover:bg-indigo-100 focus-visible:outline-2 lg:hidden"
              @click="closeSidebar">
        <XMarkIcon class="size-6" aria-hidden="true" />
      </button>
      <SidePanel :theme="theme" :recent-files="recentFiles" @home="resetFeed" @toggle-theme="toggleTheme"
                 :history-error="historyError" :history-storage-error="historyStorageError"
                 @open-history="reopenFeed" @clear-history="setRecentFiles([])" />
    </div>
    <div class="min-w-0 flex-1" :inert="sidebarOpen">
      <header ref="fileHeader" class="sticky top-0 z-50 bg-[#F0F0FA]" :class="{ 'lg:hidden': !loadedFile }">
        <div class="grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center border-b border-[#7977A6] px-2 lg:hidden">
          <button ref="sidebarToggle" type="button" aria-label="Open site menu" aria-controls="site-sidebar"
                  :aria-expanded="sidebarOpen"
                  class="grid size-11 cursor-pointer place-items-center rounded text-[#4A4966] hover:bg-indigo-100 focus-visible:outline-2"
                  @click="openSidebar">
            <Bars3Icon class="size-6" aria-hidden="true" />
          </button>
          <RouterLink to="/" class="justify-self-center rounded text-center text-base font-bold text-[#4A4966] focus-visible:outline-2"
                      @click.prevent="resetFeed">GTFS-RT Toolbox</RouterLink>
        </div>
        <FileNavigation v-if="loadedFile" :file-name="loadedFile.name" :active-view="activeView"
                        :feed-header="loadedFile.feed.header" :has-map="hasMap"
                        :can-refresh="canRefresh" :is-refreshing="refreshController !== null"
                        :refresh-interval-seconds="refreshIntervalSeconds"
                        @change-refresh-interval="setRefreshInterval"
                        @select-view="selectView" @refresh="refreshFeed" @close="resetFeed" />
        <p v-if="refreshError" role="alert" class="px-4 py-2 text-sm text-red-700">{{ refreshError }}</p>
      </header>
      <main>
      <RouterView v-slot="{ Component, route }">
          <component :is="Component" :key="route.name + ':' + viewerKey"
                     v-bind="route.name === 'feed' ? { loadedFile, activeView, theme } : {}"
                     @feed-loaded="handleFeedLoaded" />
      </RouterView>
      </main>
    </div>
  </div>
</template>

<script>
import { markRaw } from 'vue';
import { RouterLink, RouterView } from 'vue-router';
import { Bars3Icon, XMarkIcon } from '@heroicons/vue/24/outline';
import FileNavigation from '@/components/FileNavigation.vue';
import SidePanel from '@/components/SidePanel.vue';
import { decodeFeed, downloadFeed } from '@/utils/feedLoading.js';
import { getFeedTimestampIso } from '@/utils/fileDetails.js';
import { getVehicleEntities } from '@/utils/vehiclePositions.js';
import { HISTORY_LIMIT, readFeedHistory, writeFeedHistory } from '@/utils/feedHistory.js';

function savedTheme() {
  try {
    return localStorage.getItem('theme') === 'dark' ? 'dark' : 'light';
  } catch (_) {
    return 'light';
  }
}

export default {
  name: "App",
  components: { RouterLink, RouterView, FileNavigation, SidePanel, Bars3Icon, XMarkIcon },
  data() {
    return {
      loadedFile: null,
      sidebarOpen: false,
      sidebarBreakpoint: null,
      activeView: 'json',
      viewerKey: 0,
      fileVersion: 0,
      theme: savedTheme(),
      recentFiles: readFeedHistory(),
      historyError: '',
      historyController: null,
      historyStorageError: '',
      refreshController: null,
      refreshError: '',
      refreshIntervalSeconds: 0,
      refreshTimer: null,
    }
  },
  watch: {
    '$route.fullPath'() {
      this.cancelHistoryOpen();
      this.closeSidebar();
    },
    '$route.name'(name) {
      if (name !== 'feed') this.clearFeedRefresh();
    },
    theme: {
      immediate: true,
      handler(theme) {
        document.documentElement.dataset.theme = theme;
        document.documentElement.style.colorScheme = theme;
        try { localStorage.setItem('theme', theme); } catch (_) { /* Storage may be unavailable. */ }
      },
    },
  },
  mounted() {
    this.sidebarBreakpoint = markRaw(window.matchMedia('(min-width: 64rem)'));
    this.sidebarBreakpoint.addEventListener('change', this.onSidebarBreakpointChange);
  },
  beforeUnmount() {
    this.sidebarBreakpoint?.removeEventListener('change', this.onSidebarBreakpointChange);
    this.cancelHistoryOpen();
    this.clearFeedRefresh();
  },
  computed: {
    canRefresh() {
      return this.loadedFile?.source === 'url' && Boolean(this.loadedFile.url);
    },
    hasMap() {
      return this.loadedFile ? getVehicleEntities(this.loadedFile.feed).length > 0 : false;
    },
  },
  methods: {
    openSidebar() {
      this.sidebarOpen = true;
      this.$nextTick(() => this.$refs.sidebarClose?.focus());
    },
    closeSidebar() {
      if (!this.sidebarOpen) return;
      this.sidebarOpen = false;
      if (!this.sidebarBreakpoint?.matches) {
        this.$nextTick(() => this.$refs.sidebarToggle?.focus({ preventScroll: true }));
      }
    },
    onSidebarBreakpointChange(event) {
      if (event.matches) this.closeSidebar();
    },
    keepSidebarFocus(event) {
      if (!this.sidebarOpen) return;
      const controls = event.currentTarget.querySelectorAll('a[href], button:not(:disabled)');
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey ? event.target === first : event.target === last) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    },
    toggleTheme() {
      this.theme = this.theme === 'light' ? 'dark' : 'light';
    },
    setLoadedFile(file) {
      this.fileVersion += 1;
      this.loadedFile = { ...file, feed: markRaw(file.feed), version: this.fileVersion };
    },
    setRecentFiles(files) {
      this.cancelHistoryOpen();
      this.recentFiles = files;
      this.historyError = '';
      try {
        writeFeedHistory(files);
        this.historyStorageError = '';
      } catch (_) {
        this.historyStorageError = files.length
          ? 'Some history entries may disappear when you reload.'
          : 'Unable to clear saved history from browser storage.';
      }
    },
    async handleFeedLoaded(file) {
      const { name, source, url } = file;
      const entry = { name, source, timestampIso: getFeedTimestampIso(file.feed.header) };
      if (source === 'url' || source === 'example') entry.url = url;
      this.setRecentFiles([entry, ...this.recentFiles].slice(0, HISTORY_LIMIT));
      await this.openFeed(file);
    },
    cancelHistoryOpen() {
      this.historyController?.abort();
      this.historyController = null;
    },
    async reopenFeed({ name, source, url }) {
      if (!url || (source !== 'url' && source !== 'example')) return;
      this.cancelHistoryOpen();
      const controller = new AbortController();
      this.historyController = controller;
      this.historyError = '';
      let file;
      try {
        const bytes = await downloadFeed(url, {
          signal: controller.signal,
          cache: source === 'url' ? 'no-store' : 'default',
        });
        if (controller.signal.aborted) return;
        file = decodeFeed(bytes, name, { source, url });
      } catch (_) {
        if (!controller.signal.aborted) this.historyError = 'Unable to load this feed from its saved link.';
        return;
      } finally {
        if (this.historyController === controller) this.historyController = null;
      }
      await this.openFeed(file);
    },
    async openFeed(file) {
      this.closeSidebar();
      this.clearFeedRefresh();
      this.setLoadedFile(file);
      this.activeView = this.hasMap ? 'map' : 'json';
      if (this.$route.name !== 'feed') await this.$router.push('/feed');
      this.scrollToFeed();
    },
    setRefreshInterval(seconds) {
      clearInterval(this.refreshTimer);
      this.refreshIntervalSeconds = seconds;
      this.refreshTimer = seconds > 0 && this.canRefresh
        ? setInterval(() => this.refreshFeed(), seconds * 1000)
        : null;
    },
    clearFeedRefresh() {
      this.setRefreshInterval(0);
      this.refreshController?.abort();
      this.refreshController = null;
      this.refreshError = '';
    },
    async refreshFeed() {
      if (!this.canRefresh || this.refreshController) {
        console.info('[Feed refresh] Request skipped', {
          canRefresh: this.canRefresh,
          alreadyRefreshing: Boolean(this.refreshController),
        });
        return;
      }

      const previousFile = this.loadedFile;
      const { name, source, url } = previousFile;
      const controller = new AbortController();
      this.refreshController = controller;
      this.refreshError = '';

      let stage = 'download';
      try {
        console.info('[Feed refresh] Fetching feed with browser cache bypassed');
        const bytes = await downloadFeed(url, { cache: 'no-store', signal: controller.signal });
        if (controller.signal.aborted) {
          console.info('[Feed refresh] Request canceled');
          return;
        }
        console.info('[Feed refresh] Download complete', { bytes: bytes.byteLength });

        stage = 'decode';
        const file = decodeFeed(bytes, name, { source, url });
        console.info('[Feed refresh] Feed decoded', {
          previousTimestamp: Object.hasOwn(previousFile.feed.header, 'timestamp')
            ? previousFile.feed.header.timestamp.toString() : null,
          receivedTimestamp: Object.hasOwn(file.feed.header, 'timestamp')
            ? file.feed.header.timestamp.toString() : null,
          previousEntities: previousFile.feed.entity.length,
          receivedEntities: file.feed.entity.length,
        });

        stage = 'update';
        this.setLoadedFile(file);
        if (this.activeView === 'map' && !this.hasMap) this.activeView = 'json';
        await this.$nextTick();
        if (!controller.signal.aborted) {
          console.info('[Feed refresh] Viewer updated', {
            version: this.loadedFile.version,
            activeView: this.activeView,
          });
        }
      } catch (error) {
        if (controller.signal.aborted) {
          console.info('[Feed refresh] Request canceled');
        } else {
          this.refreshError = 'Unable to refresh this feed. The last loaded data is still displayed.';
          console.error('[Feed refresh] Failed', { stage, message: error.message });
        }
      } finally {
        if (this.refreshController === controller) this.refreshController = null;
      }
    },
    async selectView(view) {
      this.activeView = view;
      if (this.$route.name !== 'feed') await this.$router.push('/feed');
      this.scrollToFeed();
    },
    async scrollToFeed() {
      await this.$nextTick();
      // Run after Vue Router's scroll restoration and the view's DOM update.
      requestAnimationFrame(() => {
        const content = document.getElementById('feed-content');
        if (!content) return;
        window.scrollTo({
          top: window.scrollY + content.getBoundingClientRect().top - (this.$refs.fileHeader?.offsetHeight || 0),
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
      });
    },
    async resetFeed() {
      this.cancelHistoryOpen();
      this.closeSidebar();
      this.clearFeedRefresh();
      await this.$router.push('/');
      this.loadedFile = null;
      this.activeView = 'json';
      this.viewerKey += 1;
      await this.$nextTick();
      requestAnimationFrame(() => window.scrollTo({
        top: 0,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      }));
    },
  },
}
</script>

<style>
body:has(.mobile-sidebar-open) {
  overflow: hidden;
}
</style>

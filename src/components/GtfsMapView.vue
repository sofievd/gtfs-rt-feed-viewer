<template>
  <div class="vehicle-map-view">
    <p v-if="!positions.length" class="flex-1 rounded-xl border border-gray-200 p-6 text-center text-gray-600">
      No valid vehicle positions are available in this feed.
    </p>
    <template v-else>
      <p v-if="mapError" role="status" class="mb-3 shrink-0 text-sm text-amber-800">
        {{ mapError }}
      </p>
      <div v-if="apiKey" ref="mapContainer" class="vehicle-map rounded-xl border border-gray-200"
           role="region" aria-label="Vehicle positions map"></div>
    </template>
    <p class="shrink-0 py-3 text-sm text-gray-600" role="status">
      {{ positions.length }} valid vehicle positions out of {{ entities.length }}, {{ skippedCount }} errors
    </p>
  </div>
</template>

<script>
import { markRaw } from 'vue';
import { config, LngLatBounds, Map, Marker, Popup } from '@maptiler/sdk';
import '@maptiler/sdk/dist/maptiler-sdk.css';
import { getVehiclePositions } from '@/utils/vehiclePositions.js';

const apiKey = import.meta.env.VITE_MAPTILER_API_KEY?.trim();
const mapLoadError = 'Unable to load the MapTiler map. Check the browser key, allowed origin, and network connection.';

export default {
  name: 'GtfsMapView',
  props: {
    entities: { type: Array, required: true },
    theme: { type: String, default: 'light' },
  },
  data() {
    return { apiKey, map: null, markers: [], resizeObserver: null, mapError: '' }
  },
  computed: {
    vehiclePositions() {
      return getVehiclePositions(this.entities);
    },
    positions() {
      return this.vehiclePositions.positions;
    },
    skippedCount() {
      return this.vehiclePositions.skippedCount;
    },
    mapStyle() {
      const style = this.theme === 'dark' ? 'base-v4-dark' : 'base-v4';
      const url = new URL(`https://api.maptiler.com/maps/${style}/style.json`);
      url.searchParams.set('key', this.apiKey);
      return url.href;
    },
  },
  mounted() {
    this.createMap();
  },
  activated() {
    this.$nextTick(() => this.map?.resize());
  },
  beforeUnmount() {
    this.destroyMap();
  },
  watch: {
    entities() {
      this.destroyMap();
      this.$nextTick(this.createMap);
    },
    theme() {
      if (!this.map) return;
      this.mapError = '';
      this.map.setStyle(this.mapStyle);
    },
  },
  methods: {
    createMap() {
      if (this.map || !this.positions.length) return;
      if (!this.apiKey) {
        this.mapError = 'MapTiler requires a browser API key. Set VITE_MAPTILER_API_KEY to enable the map.';
        return;
      }

      const container = this.$refs.mapContainer;
      if (!container) return;

      this.mapError = '';
      config.apiKey = this.apiKey;
      const firstPosition = this.positions[0];
      const center = [firstPosition.longitude, firstPosition.latitude];
      try {
        this.map = markRaw(new Map({ container, style: this.mapStyle, center, zoom: 16 }));
        this.map.on('error', () => {
          this.mapError = mapLoadError;
        });

        const bounds = new LngLatBounds();
        for (const position of this.positions) {
          const coordinate = [position.longitude, position.latitude];
          bounds.extend(coordinate);
          const label = position.entity.vehicle.vehicle?.label ||
            position.entity.vehicle.vehicle?.id || position.entity.id || 'Vehicle';
          const marker = new Marker({
            element: this.createIcon(position.bearing, String(label)),
            rotationAlignment: 'map',
          }).setLngLat(coordinate);
          this.map.addMarker(marker);
          marker.setPopup(new Popup({ offset: 16 }).setDOMContent(this.createPopup(position)));
          this.markers.push(markRaw(marker));
        }

        if (this.positions.length > 1) {
          this.map.fitBounds(bounds, { padding: 24, maxZoom: 16, duration: 0 });
        }

        this.resizeObserver = markRaw(new ResizeObserver(() => this.map?.resize()));
        this.resizeObserver.observe(container);
      } catch (_) {
        if (this.map) {
          this.destroyMap();
        } else {
          container.replaceChildren();
        }
        this.mapError = mapLoadError;
      }
    },
    createIcon(bearing, label) {
      const icon = document.createElement('div');
      icon.className = 'vehicle-map-symbol';
      icon.title = label;
      icon.setAttribute('aria-label', label);
      if (bearing !== null) {
        const arrow = document.createElement('span');
        arrow.className = 'vehicle-map-direction';
        arrow.style.transform = 'rotate(' + bearing + 'deg)';
        icon.append(arrow);
      }
      const dot = document.createElement('span');
      dot.className = 'vehicle-map-dot';
      icon.append(dot);
      return icon;
    },
    createPopup(position) {
      const { entity, latitude, longitude, bearing } = position;
      const vehicle = entity.vehicle;
      const fields = [
        ['Vehicle', vehicle.vehicle?.label],
        ['Vehicle ID', vehicle.vehicle?.id],
        ['Entity ID', entity.id],
        ['Route ID', vehicle.trip?.routeId],
        ['Trip ID', vehicle.trip?.tripId],
        ['Latitude', latitude],
        ['Longitude', longitude],
        ['Bearing', bearing === null ? null : bearing + '°'],
      ];
      const popup = document.createElement('dl');
      for (const [label, value] of fields) {
        if (value == null || value === '') continue;
        const term = document.createElement('dt');
        term.className = 'font-semibold';
        term.textContent = label;
        const detail = document.createElement('dd');
        detail.className = 'mb-2 break-words';
        detail.textContent = String(value);
        popup.append(term, detail);
      }
      return popup;
    },
    destroyMap() {
      this.resizeObserver?.disconnect();
      this.resizeObserver = null;
      for (const marker of this.markers) marker.remove();
      this.markers = [];
      this.map?.remove();
      this.map = null;
    },
  },
}
</script>

<style scoped>
.vehicle-map-view {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 136px);
  height: calc(100dvh - 136px);
}

.vehicle-map {
  flex: 1;
  min-height: 0;
  width: 100%;
  /* Keep map controls below the site header. */
  isolation: isolate;
  z-index: 0;
}

.vehicle-map :deep(.vehicle-map-symbol) {
  cursor: pointer;
  width: 32px;
  height: 32px;
}

.vehicle-map :deep(.vehicle-map-dot) {
  position: absolute;
  left: 10px;
  top: 10px;
  width: 12px;
  height: 12px;
  border: 2px solid white;
  border-radius: 50%;
  background: #312e81;
  box-shadow: 0 1px 4px #0006;
}

.vehicle-map :deep(.vehicle-map-direction) {
  position: absolute;
  inset: 0;
  transform-origin: center;
}

.vehicle-map :deep(.vehicle-map-direction::before) {
  content: '';
  position: absolute;
  left: 11px;
  top: 0;
  border-left: 5px solid transparent;
  border-right: 5px solid transparent;
  border-bottom: 9px solid #312e81;
}
</style>

import root from '@/assets/gtfs-realtime.js';

export async function downloadFeed(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`Failed to download feed (HTTP ${response.status})`);
  return new Uint8Array(await response.arrayBuffer());
}

function formatFeedAge(header, loadedAt) {
  if (!Number.isFinite(loadedAt) || !header || !Object.hasOwn(header, 'timestamp') ||
      header.timestamp == null) return '-';

  const timestamp = Number(header.timestamp.toString());
  if (!Number.isSafeInteger(timestamp) || timestamp < 0) return '-';

  const ageSeconds = Math.floor(loadedAt / 1000) - timestamp;
  const seconds = Math.abs(ageSeconds);
  const sign = ageSeconds < 0 ? '-' : '';
  return seconds < 60
    ? sign + seconds + 's'
    : sign + Math.floor(seconds / 60) + 'min ' + (seconds % 60) + 's';
}

export function decodeFeed(bytes, name, { source = 'upload', url = null, loadedAt = Date.now(), ageLabel } = {}) {
  const feed = root.transit_realtime.FeedMessage.decode(bytes);
  return {
    feed,
    name,
    size: bytes.byteLength,
    bytes,
    source,
    url,
    loadedAt,
    ageLabel: ageLabel ?? formatFeedAge(feed.header, loadedAt),
  };
}

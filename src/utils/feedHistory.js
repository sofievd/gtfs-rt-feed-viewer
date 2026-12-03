export const HISTORY_LIMIT = 10;

const HISTORY_KEY = 'gtfs-file-history';

function historyMetadata(entry) {
  if (typeof entry?.name !== 'string') return null;
  const { name, source, timestampIso } = entry;
  const metadata = { name, source, timestampIso: typeof timestampIso === 'string' ? timestampIso : null };
  if (source === 'upload') return metadata;
  if ((source === 'url' || source === 'example') && typeof entry.url === 'string' && entry.url) {
    return { ...metadata, url: entry.url };
  }
  return null;
}

export function readFeedHistory() {
  try {
    const stored = sessionStorage.getItem(HISTORY_KEY);
    if (stored === null) return [];
    const history = JSON.parse(stored);
    const entries = Array.isArray(history)
      ? history.map(historyMetadata).filter(Boolean).slice(0, HISTORY_LIMIT)
      : [];
    if (JSON.stringify(entries) !== stored) {
      try {
        writeFeedHistory(entries);
      } catch (_) {
        // Remove the old snapshots if writing the replacement fails.
        sessionStorage.removeItem(HISTORY_KEY);
      }
    }
    return entries;
  } catch (_) {
    return [];
  }
}

export function writeFeedHistory(history) {
  if (history.length) {
    sessionStorage.setItem(HISTORY_KEY, JSON.stringify(history.map(historyMetadata).filter(Boolean)));
  } else {
    sessionStorage.removeItem(HISTORY_KEY);
  }
}

export const HISTORY_LIMIT = 10;

const HISTORY_KEY = 'gtfs-file-history';

export function readFeedHistory() {
  try {
    const history = JSON.parse(sessionStorage.getItem(HISTORY_KEY));
    return Array.isArray(history)
      ? history.filter(entry => typeof entry?.name === 'string' && typeof entry.bytes === 'string')
        .slice(0, HISTORY_LIMIT)
      : [];
  } catch (_) {
    return [];
  }
}

export function writeFeedHistory(history) {
  if (history.length) {
    sessionStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } else {
    sessionStorage.removeItem(HISTORY_KEY);
  }
}

export function encodeFeedSnapshot(bytes) {
  const chunks = [];
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 8192)));
  }
  return btoa(chunks.join(''));
}

export function decodeFeedSnapshot(snapshot) {
  return Uint8Array.from(atob(snapshot), character => character.charCodeAt(0));
}

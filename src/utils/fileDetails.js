const hasField = (value, field) => Object.prototype.hasOwnProperty.call(value, field);
const missing = 'Not provided';

function formatDate(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : missing;
}

function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return missing;
  const units = ['B', 'KiB', 'MiB', 'GiB'];
  const unit = bytes === 0 ? 0 : Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const readable = (bytes / 1024 ** unit).toLocaleString('en-US', { maximumFractionDigits: 2 });
  return readable + ' ' + units[unit] + ' (' + bytes.toLocaleString('en-US') + ' bytes)';
}

export function getFileDetails(file) {
  const header = file.feed.header || {};
  const entities = file.feed.entity || [];
  const timestamp = hasField(header, 'timestamp') ? header.timestamp?.toString() : null;
  const timestampDate = timestamp == null ? missing : formatDate(Number(timestamp) * 1000);
  const incrementality = header.incrementality ?? 0;
  const sourceLabels = { url: 'URL', upload: 'Upload', example: 'Example' };
  let firstUpdated = Infinity;
  let lastUpdated = -Infinity;
  for (const entity of entities) {
    for (const update of [entity.vehicle, entity.tripUpdate]) {
      if (!update || !hasField(update, 'timestamp') || update.timestamp == null) continue;
      const seconds = Number(update.timestamp.toString());
      if (!Number.isFinite(seconds) || seconds < 0 || formatDate(seconds * 1000) === missing) continue;
      firstUpdated = Math.min(firstUpdated, seconds);
      lastUpdated = Math.max(lastUpdated, seconds);
    }
  }
  const rows = [
    { label: 'Filename', value: file.name || missing },
    { label: 'Size', value: formatSize(file.size) },
    { label: 'Source', value: sourceLabels[file.source] ?? missing },
  ];
  if (file.source === 'url' || file.source === 'example') rows.push({ label: 'Source URL', value: file.url || missing });
  rows.push(
    { label: 'GTFS Realtime version', value: header.gtfsRealtimeVersion || missing },
    { label: 'Feed timestamp (UTC)', value: timestamp == null ? missing : timestampDate === missing ? missing : timestampDate},
      { label: 'First updated (UTC)', value: formatDate(firstUpdated * 1000) },
      { label: 'Last updated (UTC)', value: formatDate(lastUpdated * 1000) },
    { label: 'Incrementality', value: incrementality === 0 ? 'FULL_DATASET' : incrementality === 1 ? 'DIFFERENTIAL' : 'Unknown (' + incrementality + ')' },
    { label: 'Total entities', value: entities.length },
    { label: 'Vehicle positions', value: entities.filter(entity => entity.vehicle != null).length },
    { label: 'Trip updates', value: entities.filter(entity => entity.tripUpdate != null).length },
    { label: 'Alerts', value: entities.filter(entity => entity.alert != null).length },
    { label: 'Deleted entities', value: entities.filter(entity => entity.isDeleted).length },
  );
  return rows;
}

export function getFeedTimestampIso(header) {
  if (!header || !hasField(header, 'timestamp') || header.timestamp == null) return null;
  const seconds = Number(header.timestamp.toString());
  const date = new Date(seconds * 1000);
  return seconds >= 0 && Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

/** Generate the ContextCon traffic report for the supplied records. */

const STREAM_MEDIA_TYPE = 'text/event-stream'

function toHeaderEntries(headers) {
  if (headers == null) return []

  if (Array.isArray(headers)) {
    if (headers.length > 0 && Array.isArray(headers[0])) {
      return headers
        .filter((pair) => Array.isArray(pair) && pair.length >= 2)
        .map((pair) => [pair[0], pair[1]])
    }

    const entries = []
    for (let i = 0; i + 1 < headers.length; i += 2) {
      entries.push([headers[i], headers[i + 1]])
    }
    return entries
  }

  if (typeof headers === 'object') return Object.entries(headers)
  return []
}

function effectiveContentType(headers) {
  let contentType

  for (const [name, rawValue] of toHeaderEntries(headers)) {
    if (typeof name !== 'string' || name.trim().toLowerCase() !== 'content-type') continue

    const value = Array.isArray(rawValue) ? rawValue[rawValue.length - 1] : rawValue
    contentType = value == null ? undefined : String(value)
  }

  return contentType
}

function isEventStream(contentType) {
  if (typeof contentType !== 'string') return false
  const mediaType = contentType.split(';', 1)[0].trim().toLowerCase()
  return mediaType === STREAM_MEDIA_TYPE
}

export function report(records) {
  const list = Array.isArray(records) ? records : []
  let stream = 0
  let ordinary = 0
  let cancelled = 0

  for (const record of list) {
    if (!record?.completed) {
      cancelled += 1
      continue
    }

    if (isEventStream(effectiveContentType(record.sentHeaders))) {
      stream += 1
    } else {
      ordinary += 1
    }
  }

  return {
    schema: 'contextcon.traffic.v1',
    total: list.length,
    stream,
    ordinary,
    cancelled,
  }
}

/** Generate the ContextCon traffic report for the supplied records. */
export function report(records) {
  const rows = Array.isArray(records) ? records : Array.from(records ?? [])

  let stream = 0
  let ordinary = 0
  let cancelled = 0

  for (const record of rows) {
    if (!record?.completed) {
      cancelled += 1
      continue
    }

    const contentType = getSentContentType(record.sentHeaders)
    const mediaType = contentType
      ? String(contentType).split(';', 1)[0].trim().toLowerCase()
      : ''

    if (mediaType === 'text/event-stream') {
      stream += 1
    } else {
      ordinary += 1
    }
  }

  return {
    schema: 'contextcon.traffic.v1',
    total: rows.length,
    stream,
    ordinary,
    cancelled
  }
}

function getSentContentType(sentHeaders) {
  if (!sentHeaders) return null

  if (Array.isArray(sentHeaders)) {
    if (!Array.isArray(sentHeaders[0])) {
      for (let i = 0; i + 1 < sentHeaders.length; i += 2) {
        if (String(sentHeaders[i]).toLowerCase() === 'content-type') {
          return firstValue(sentHeaders[i + 1])
        }
      }
      return null
    }

    for (const entry of sentHeaders) {
      if (
        Array.isArray(entry) &&
        entry.length >= 2 &&
        String(entry[0]).toLowerCase() === 'content-type'
      ) {
        return firstValue(entry[1])
      }
    }
    return null
  }

  if (typeof sentHeaders.entries === 'function') {
    for (const [name, value] of sentHeaders.entries()) {
      if (String(name).toLowerCase() === 'content-type') {
        return firstValue(value)
      }
    }
    return null
  }

  if (typeof sentHeaders === 'object') {
    for (const [name, value] of Object.entries(sentHeaders)) {
      if (name.toLowerCase() === 'content-type') {
        return firstValue(value)
      }
    }
  }

  return null
}

function firstValue(value) {
  return Array.isArray(value) ? value[0] : value
}

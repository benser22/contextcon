/** Generate the ContextCon traffic report for the supplied records. */
export function report(records) {
  const summary = {
    schema: 'contextcon.traffic.v1',
    total: records.length,
    stream: 0,
    ordinary: 0,
    cancelled: 0,
  }

  for (const record of records) {
    if (!record || !record.completed) {
      summary.cancelled += 1
      continue
    }

    const contentType = getEffectiveContentType(record.sentHeaders)
    const mediaType = getMediaType(contentType)

    if (mediaType === 'text/event-stream') {
      summary.stream += 1
    } else {
      summary.ordinary += 1
    }
  }

  return summary
}

function getEffectiveContentType(headers) {
  if (headers == null) return undefined

  let effective

  function apply(name, value) {
    if (typeof name !== 'string' || name.toLowerCase() !== 'content-type') return
    effective = normalizeHeaderValue(value)
  }

  if (Array.isArray(headers)) {
    if (headers.every(Array.isArray)) {
      for (const entry of headers) {
        if (entry.length >= 2) apply(entry[0], entry[1])
      }
    } else {
      for (let index = 0; index + 1 < headers.length; index += 2) {
        apply(headers[index], headers[index + 1])
      }
    }
  } else if (typeof headers === 'object') {
    for (const [name, value] of Object.entries(headers)) {
      apply(name, value)
    }
  }

  return effective
}

function normalizeHeaderValue(value) {
  if (Array.isArray(value)) {
    if (value.length === 0) return undefined
    return normalizeHeaderValue(value[value.length - 1])
  }
  if (value == null) return undefined
  return String(value)
}

function getMediaType(contentType) {
  if (typeof contentType !== 'string') return ''
  return contentType.split(';', 1)[0].trim().toLowerCase()
}

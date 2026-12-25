/** Generate the ContextCon traffic report for the supplied records. */
export function report(records) {
  const list = Array.isArray(records) ? records : [];
  let stream = 0;
  let ordinary = 0;
  let cancelled = 0;

  for (const record of list) {
    if (record && record.completed === false) {
      cancelled += 1;
      continue;
    }

    const mediaType = effectiveContentType(record?.sentHeaders);
    if (mediaType === 'text/event-stream') {
      stream += 1;
    } else {
      ordinary += 1;
    }
  }

  return {
    schema: 'contextcon.traffic.v1',
    total: list.length,
    stream,
    ordinary,
    cancelled,
  };
}

function effectiveContentType(headers) {
  let value;

  const apply = (name, headerValue) => {
    if (typeof name !== 'string' && typeof name !== 'number') return;
    if (String(name).toLowerCase() !== 'content-type') return;

    if (headerValue === undefined || headerValue === null) {
      value = undefined;
      return;
    }

    if (Array.isArray(headerValue)) {
      if (headerValue.length === 0) {
        value = undefined;
      } else {
        for (const item of headerValue) {
          apply('content-type', item);
        }
      }
      return;
    }

    value = headerValue;
  };

  const applyPairs = (entries) => {
    for (const entry of entries) {
      if (Array.isArray(entry) && entry.length >= 2) {
        apply(entry[0], entry[1]);
      }
    }
  };

  if (headers == null) return null;

  if (Array.isArray(headers)) {
    if (headers.length > 0 && Array.isArray(headers[0])) {
      applyPairs(headers);
    } else {
      for (let i = 0; i + 1 < headers.length; i += 2) {
        apply(headers[i], headers[i + 1]);
      }
    }
  } else if (typeof headers === 'object') {
    if (typeof headers.entries === 'function') {
      applyPairs(headers.entries());
    } else {
      for (const name of Object.keys(headers)) {
        apply(name, headers[name]);
      }
    }
  }

  if (value === undefined || value === null) return null;
  const mediaType = String(value).split(';', 1)[0].trim().toLowerCase();
  return mediaType || null;
}

import { randomUUID } from 'node:crypto'

export function parseTitle(input: unknown) {
  if (!input || typeof input !== 'object' || !('title' in input)
    || Object.keys(input).length !== 1 || typeof input.title !== 'string') return
  const title = input.title.trim()
  if (title.length && title.length <= 120) return title
}

export class Tasks {
  private readonly entries = new Map<string, { id: string, title: string }>()

  list() {
    return [...this.entries.values()]
  }

  create(key: string, title: string) {
    const previous = this.entries.get(key)
    if (previous) return previous.title === title ? { status: 200, task: previous } : undefined
    const task = { id: randomUUID(), title }
    this.entries.set(key, task)
    return { status: 201, task }
  }
}

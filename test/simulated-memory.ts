import type { DecisionMemory } from '../src/memory.js'

// Simulación local para pruebas, sin Meko ni persistencia.
export class SimulatedMemory implements DecisionMemory {
  private readonly records: { id: string, decision: string }[] = []

  async add(decision: string) {
    const id = 'sim-' + (this.records.length + 1)
    this.records.push({ id, decision })
    return id
  }

  async search(query: string) {
    return this.records.filter(record => record.decision.includes(query))
  }
}

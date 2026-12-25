// Puerto para el experimento de agentes. La API de tareas funciona sin memoria.
export interface DecisionMemory<Receipt = string, Matches = readonly { id: string, decision: string }[]> {
  add(decision: string): Promise<Receipt>
  search(query: string): Promise<Matches>
}

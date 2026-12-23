import { DEFAULT_CATEGORIES, DEFAULT_HABITS, ENTITIES, emptyData, type Data, type Draft, type Entity, type Row, type Table } from '../shared/entities.ts'

let n = 0
/** Linha completa com os padrões da tabela, para os testes só dizerem o que importa. */
export function row<T extends Table>(table: T, draft: Draft<T>): Row<T> {
  const base: Record<string, unknown> = { id: `${table}-${++n}`, created_at: new Date(1.7e12 + n).toISOString() }
  for (const [k, f] of Object.entries((ENTITIES[table] as Entity).fields)) base[k] = f.default ?? null
  return { ...base, ...draft } as Row<T>
}
export function data(over: Partial<Data> = {}): Data {
  return {
    ...emptyData(),
    categories: DEFAULT_CATEGORIES.map((c, position) => row('categories', { ...c, position })),
    habits: DEFAULT_HABITS.map((h, position) => row('habits', { ...h, position })),
    ...over,
  }
}

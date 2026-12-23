/**
 * Fonte única da verdade das tabelas. Daqui saem o SQL, a validação da API e os tipos do app.
 * Para criar uma coluna nova basta declará-la: o servidor a adiciona na próxima abertura.
 */
export type Kind = 'text' | 'int' | 'real' | 'bool' | 'date' | 'json'

export interface Field<T = unknown> {
  kind: Kind
  required?: boolean
  default?: unknown
  oneOf?: readonly string[]
  min?: number
  max?: number
  ref?: { table: string; onDelete: 'cascade' | 'set null' }
  readonly _type?: T
}

type Opt = Omit<Field, 'kind' | 'required' | '_type'>
const make = <T>(kind: Kind, o: Opt & { required?: boolean } = {}) => ({ kind, ...o }) as Field<T>

const text = (o?: Opt) => make<string | null>('text', o)
const textReq = (o?: Opt) => make<string>('text', { ...o, required: true })
const int = (o?: Opt) => make<number | null>('int', o)
const intReq = (o?: Opt) => make<number>('int', { ...o, required: true })
const real = (o?: Opt) => make<number | null>('real', o)
const realReq = (o?: Opt) => make<number>('real', { ...o, required: true })
const bool = (d: boolean) => make<boolean>('bool', { default: d, required: true })
const date = () => make<string | null>('date')
const dateReq = () => make<string>('date', { required: true })
const json = <T>(d: T) => make<T>('json', { default: d, required: true })
const choice = <const T extends readonly string[]>(oneOf: T, d?: T[number]) =>
  make<T[number]>('text', { oneOf, required: true, default: d })
const owner = (table: string) => make<string>('text', { required: true, ref: { table, onDelete: 'cascade' } })
const link = (table: string) => make<string | null>('text', { ref: { table, onDelete: 'set null' } })

export interface Entity {
  fields: Record<string, Field>
  unique?: string[][]
  index?: string[][]
}
const entity = <F extends Record<string, Field>>(fields: F, o: Omit<Entity, 'fields'> = {}) => ({ fields, ...o })

export const METHODS = ['pix', 'credit', 'debit', 'cash', 'boleto', 'other'] as const
export const VEHICLE_TYPES = ['moto', 'carro', 'outro'] as const
export const ACTIVITY_TYPES = ['pedal', 'corrida', 'caminhada', 'natação', 'outro'] as const
export const BOOK_STATUS = ['reading', 'queue', 'wishlist', 'done', 'dropped'] as const
export const MUSCLES = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Quadríceps', 'Posterior', 'Glúteos', 'Panturrilha', 'Abdômen', 'Trapézio', 'Antebraço', 'Cardio'] as const

export const ENTITIES = {
  // Dinheiro
  categories: entity({
    name: textReq(),
    type: choice(['expense', 'income'], 'expense'),
    budget_cents: int({ min: 0 }),
    position: intReq({ default: 0 }),
    archived: bool(false),
  }),
  recurring: entity({
    name: textReq(),
    type: choice(['expense', 'income'], 'expense'),
    category_id: link('categories'),
    amount_cents: intReq({ min: 1 }),
    frequency: choice(['monthly', 'weekly', 'yearly'], 'monthly'),
    due_day: intReq({ min: 1, max: 31, default: 1 }),
    due_weekday: int({ min: 0, max: 6 }),
    due_month: int({ min: 1, max: 12 }),
    start_date: date(),
    active: bool(true),
    notes: text(),
  }),
  transactions: entity(
    {
      description: textReq(),
      amount_cents: intReq({ min: 1 }),
      type: choice(['expense', 'income'], 'expense'),
      category_id: link('categories'),
      date: dateReq(),
      status: choice(['paid', 'pending'], 'paid'),
      method: choice(METHODS, 'pix'),
      recurring_id: link('recurring'),
      vehicle_log_id: make<string | null>('text', { ref: { table: 'vehicle_logs', onDelete: 'cascade' } }),
      installment_group: text(),
      installment_no: int({ min: 1 }),
      installment_total: int({ min: 1 }),
      import_key: text(),
      notes: text(),
    },
    { unique: [['import_key']], index: [['date'], ['recurring_id']] },
  ),
  goals: entity({
    title: textReq(),
    target_cents: intReq({ min: 1 }),
    deadline: date(),
    paused: bool(false),
    notes: text(),
  }),
  goal_moves: entity(
    {
      goal_id: owner('goals'),
      type: choice(['deposit', 'withdraw'], 'deposit'),
      amount_cents: intReq({ min: 1 }),
      date: dateReq(),
      notes: text(),
    },
    { index: [['goal_id']] },
  ),

  // Corpo
  habits: entity({
    name: textReq(),
    icon: text(),
    kind: choice(['check', 'amount'], 'check'),
    target: realReq({ min: 0, default: 1 }),
    step: realReq({ min: 0, default: 1 }),
    unit: text(),
    days: json<number[]>([0, 1, 2, 3, 4, 5, 6]),
    source: choice(['manual', 'workout', 'activity', 'reading'], 'manual'),
    reminder: text(),
    position: intReq({ default: 0 }),
    archived: bool(false),
  }),
  habit_entries: entity(
    { habit_id: owner('habits'), date: dateReq(), value: realReq({ min: 0, default: 1 }) },
    { unique: [['habit_id', 'date']], index: [['date']] },
  ),
  checkins: entity(
    {
      date: dateReq(),
      sleep_hours: real({ min: 0, max: 24 }),
      mood: int({ min: 1, max: 5 }),
      energy: int({ min: 1, max: 5 }),
      note: text(),
    },
    { unique: [['date']] },
  ),
  activities: entity(
    {
      date: dateReq(),
      type: choice(ACTIVITY_TYPES, 'pedal'),
      km: real({ min: 0 }),
      minutes: int({ min: 0 }),
      notes: text(),
    },
    { index: [['date']] },
  ),
  workout_plans: entity({
    name: textReq(),
    description: text(),
    weekdays: json<number[]>([]),
    active: bool(true),
    position: intReq({ default: 0 }),
  }),
  plan_exercises: entity(
    {
      plan_id: owner('workout_plans'),
      name: textReq(),
      muscle: textReq({ default: 'Peito' }),
      sets: intReq({ min: 1, max: 20, default: 3 }),
      reps: textReq({ default: '8-12' }),
      load_kg: realReq({ min: 0, default: 0 }),
      rest_seconds: intReq({ min: 0, default: 90 }),
      catalog_id: text(),
      notes: text(),
      position: intReq({ default: 0 }),
    },
    { index: [['plan_id']] },
  ),
  workout_sessions: entity(
    {
      plan_id: link('workout_plans'),
      name: textReq(),
      date: dateReq(),
      minutes: intReq({ min: 0, default: 0 }),
      notes: text(),
    },
    { index: [['date']] },
  ),
  workout_sets: entity(
    {
      session_id: owner('workout_sessions'),
      exercise_id: link('plan_exercises'),
      exercise_name: textReq(),
      muscle: text(),
      set_no: intReq({ min: 1 }),
      reps: intReq({ min: 0 }),
      load_kg: realReq({ min: 0, default: 0 }),
      rpe: int({ min: 1, max: 10 }),
    },
    { index: [['session_id']] },
  ),
  measurements: entity({
    date: dateReq(),
    weight_kg: real({ min: 1 }),
    body_fat: real({ min: 0, max: 100 }),
    arm_right: real({ min: 0 }),
    arm_left: real({ min: 0 }),
    chest: real({ min: 0 }),
    waist: real({ min: 0 }),
    thigh_right: real({ min: 0 }),
    thigh_left: real({ min: 0 }),
    photo: text(),
    notes: text(),
  }),

  // Mente
  books: entity({
    title: textReq(),
    author: text(),
    cover: text(),
    status: choice(BOOK_STATUS, 'queue'),
    format: text(),
    total_pages: int({ min: 1 }),
    current_page: intReq({ min: 0, default: 0 }),
    start_date: date(),
    end_date: date(),
    rating: int({ min: 1, max: 5 }),
    learnings: text(),
  }),
  reading_sessions: entity(
    {
      book_id: owner('books'),
      date: dateReq(),
      pages: intReq({ min: 1 }),
      page_end: int({ min: 0 }),
      minutes: int({ min: 0 }),
      notes: text(),
    },
    { index: [['date']] },
  ),
  quotes: entity({
    book_id: make<string | null>('text', { ref: { table: 'books', onDelete: 'cascade' } }),
    text: textReq(),
    page: int({ min: 0 }),
    chapter: text(),
    favorite: bool(false),
  }),

  // Garagem
  vehicles: entity({
    name: textReq(),
    brand: text(),
    type: choice(VEHICLE_TYPES, 'moto'),
    plate: text(),
    color: text(),
    year: int({ min: 1900, max: 2100 }),
    odometer: intReq({ min: 0, default: 0 }),
    photo: text(),
  }),
  vehicle_logs: entity(
    {
      vehicle_id: owner('vehicles'),
      type: choice(['fuel', 'service'], 'fuel'),
      service: text(),
      date: dateReq(),
      km: int({ min: 0 }),
      cost_cents: int({ min: 0 }),
      liters: real({ min: 0 }),
      place: text(),
      receipt: text(),
      notes: text(),
    },
    { index: [['vehicle_id']] },
  ),
  service_plans: entity({
    vehicle_id: owner('vehicles'),
    service: textReq(),
    every_km: int({ min: 1 }),
    every_months: int({ min: 1 }),
  }),

  // Revisão
  reviews: entity(
    { week: dateReq(), wins: text(), lessons: text(), focus: text() },
    { unique: [['week']] },
  ),
}

export type Table = keyof typeof ENTITIES
export const TABLES = Object.keys(ENTITIES) as Table[]
export const isTable = (s: string): s is Table => Object.hasOwn(ENTITIES, s)

type Values<F> = { [K in keyof F]: F[K] extends Field<infer T> ? T : never }
export type Row<T extends Table> = { id: string; created_at: string } & Values<(typeof ENTITIES)[T]['fields']>
export type Draft<T extends Table> = Partial<Row<T>>
export type Data = { [T in Table]: Row<T>[] }
export const emptyData = (): Data => Object.fromEntries(TABLES.map((t) => [t, []])) as unknown as Data

export interface Settings {
  name: string
  savings_target_cents: number
  daily_pages: number
  backup_dir: string
  lan_enabled: boolean
}
export const DEFAULT_SETTINGS: Settings = {
  name: '', savings_target_cents: 0, daily_pages: 15, backup_dir: '', lan_enabled: false,
}

export const DEFAULT_CATEGORIES: { id: string; name: string; type: 'expense' | 'income' }[] = [
  { id: 'moradia', name: 'Moradia', type: 'expense' },
  { id: 'alimentacao', name: 'Alimentação', type: 'expense' },
  { id: 'transporte', name: 'Transporte', type: 'expense' },
  { id: 'saude', name: 'Saúde', type: 'expense' },
  { id: 'educacao', name: 'Educação', type: 'expense' },
  { id: 'lazer', name: 'Lazer', type: 'expense' },
  { id: 'assinaturas', name: 'Assinaturas', type: 'expense' },
  { id: 'compras', name: 'Compras', type: 'expense' },
  { id: 'investimentos', name: 'Investimentos', type: 'expense' },
  { id: 'outros', name: 'Outros', type: 'expense' },
  { id: 'trabalho', name: 'Trabalho', type: 'income' },
  { id: 'renda-extra', name: 'Renda extra', type: 'income' },
]

export const DEFAULT_HABITS: (Draft<'habits'> & { id: string; name: string })[] = [
  { id: 'agua', name: 'Água', icon: 'Droplets', kind: 'amount', target: 3, step: 0.25, unit: 'L' },
  { id: 'creatina', name: 'Creatina', icon: 'Zap' },
  { id: 'whey', name: 'Whey', icon: 'Milk' },
  { id: 'treino', name: 'Treino', icon: 'Dumbbell', source: 'workout', days: [1, 2, 3, 4, 5] },
  { id: 'pedal', name: 'Pedal', icon: 'Bike', source: 'activity', days: [6] },
  { id: 'leitura', name: 'Leitura', icon: 'BookOpen', source: 'reading' },
]

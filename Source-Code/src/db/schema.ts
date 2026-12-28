export const DATABASE_NAME = 'slate-signal.db';
export const CURRENT_SCHEMA_VERSION = 4;

export type SafetyStatus = 'unknown' | 'safe' | 'hazard';
export type DamageSeverity = 'low' | 'medium' | 'high' | 'critical';
export type DamageStatus = 'open' | 'in_progress' | 'resolved';
export type DamageType =
  | 'water'
  | 'crack'
  | 'fire'
  | 'electrical'
  | 'roof'
  | 'glass'
  | 'debris'
  | 'other';
export type ShotType = 'wide' | 'closeup' | 'scale';
export type UpdateKind = 'note' | 'status_change' | 'call' | 'inspection';
export type TimelineStage = 'found' | 'inspected' | 'repair_started' | 'fixed';
export type LedgerKind = 'loss' | 'repair' | 'relief';

export interface RoomRow {
  id: number;
  name: string;
  floor: string | null;
  notes: string | null;
  safety_status: SafetyStatus;
  created_at: string;
  updated_at: string;
}

export interface DamageRow {
  id: number;
  room_id: number | null;
  title: string;
  description: string | null;
  damage_type: DamageType | null;
  severity: DamageSeverity;
  status: DamageStatus;
  created_at: string;
  updated_at: string;
}

export interface PhotoRow {
  id: number;
  damage_id: number | null;
  room_id: number | null;
  uri: string;
  caption: string | null;
  shot_type: ShotType | null;
  latitude: number | null;
  longitude: number | null;
  sha256: string | null;
  taken_at: string;
  created_at: string;
}

export interface VoiceNoteRow {
  id: number;
  damage_id: number | null;
  room_id: number | null;
  uri: string;
  duration_ms: number | null;
  created_at: string;
}

export interface UpdateRow {
  id: number;
  damage_id: number | null;
  kind: UpdateKind;
  stage: TimelineStage | null;
  body: string;
  cost_inr: number | null;
  photo_uri: string | null;
  created_at: string;
}

export interface LedgerEntryRow {
  id: number;
  damage_id: number | null;
  room_id: number | null;
  kind: LedgerKind;
  amount_inr: number;
  note: string | null;
  created_at: string;
}

export interface ChecklistItemRow {
  id: number;
  room_id: number | null;
  title: string;
  category: string | null;
  is_done: 0 | 1;
  sort_order: number;
  expiry_date: string | null;
  reminder_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Migration {
  version: number;
  description: string;
  sql: string;
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    description:
      'Create rooms, damages, photos, updates, and checklist_items tables',
    sql: `
      CREATE TABLE IF NOT EXISTS rooms (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        floor TEXT,
        notes TEXT,
        safety_status TEXT NOT NULL DEFAULT 'unknown'
          CHECK (safety_status IN ('unknown', 'safe', 'hazard')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS damages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_id INTEGER REFERENCES rooms(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        description TEXT,
        severity TEXT NOT NULL DEFAULT 'medium'
          CHECK (severity IN ('low', 'medium', 'high', 'critical')),
        status TEXT NOT NULL DEFAULT 'open'
          CHECK (status IN ('open', 'in_progress', 'resolved')),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS photos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        damage_id INTEGER REFERENCES damages(id) ON DELETE CASCADE,
        room_id INTEGER REFERENCES rooms(id) ON DELETE SET NULL,
        uri TEXT NOT NULL,
        caption TEXT,
        taken_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS updates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        damage_id INTEGER REFERENCES damages(id) ON DELETE CASCADE,
        kind TEXT NOT NULL DEFAULT 'note'
          CHECK (kind IN ('note', 'status_change', 'call', 'inspection')),
        body TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS checklist_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        room_id INTEGER REFERENCES rooms(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        category TEXT,
        is_done INTEGER NOT NULL DEFAULT 0 CHECK (is_done IN (0, 1)),
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_damages_room_id ON damages(room_id);
      CREATE INDEX IF NOT EXISTS idx_damages_status ON damages(status);
      CREATE INDEX IF NOT EXISTS idx_photos_damage_id ON photos(damage_id);
      CREATE INDEX IF NOT EXISTS idx_photos_room_id ON photos(room_id);
      CREATE INDEX IF NOT EXISTS idx_updates_damage_id ON updates(damage_id);
      CREATE INDEX IF NOT EXISTS idx_checklist_done_order
        ON checklist_items(is_done, sort_order);
    `,
  },
  {
    version: 2,
    description: 'Add expiry_date and reminder_id columns to checklist_items',
    sql: `
      ALTER TABLE checklist_items ADD COLUMN expiry_date TEXT;
      ALTER TABLE checklist_items ADD COLUMN reminder_id TEXT;
    `,
  },
  {
    version: 3,
    description:
      'Add damage_type to damages, shot metadata/sha256 to photos, and create voice_notes table',
    sql: `
      ALTER TABLE damages ADD COLUMN damage_type TEXT;

      ALTER TABLE photos ADD COLUMN shot_type TEXT;
      ALTER TABLE photos ADD COLUMN latitude REAL;
      ALTER TABLE photos ADD COLUMN longitude REAL;
      ALTER TABLE photos ADD COLUMN sha256 TEXT;

      CREATE TABLE IF NOT EXISTS voice_notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        damage_id INTEGER REFERENCES damages(id) ON DELETE CASCADE,
        room_id INTEGER REFERENCES rooms(id) ON DELETE SET NULL,
        uri TEXT NOT NULL,
        duration_ms INTEGER,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_voice_notes_damage_id ON voice_notes(damage_id);
      CREATE INDEX IF NOT EXISTS idx_voice_notes_room_id ON voice_notes(room_id);
    `,
  },
  {
    version: 4,
    description:
      'Add timeline stage, cost_inr, photo_uri to updates and create ledger_entries table',
    sql: `
      ALTER TABLE updates ADD COLUMN stage TEXT;
      ALTER TABLE updates ADD COLUMN cost_inr REAL;
      ALTER TABLE updates ADD COLUMN photo_uri TEXT;

      CREATE TABLE IF NOT EXISTS ledger_entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        damage_id INTEGER REFERENCES damages(id) ON DELETE SET NULL,
        room_id INTEGER REFERENCES rooms(id) ON DELETE SET NULL,
        kind TEXT NOT NULL CHECK (kind IN ('loss', 'repair', 'relief')),
        amount_inr REAL NOT NULL,
        note TEXT,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_ledger_kind ON ledger_entries(kind);
    `,
  },
];

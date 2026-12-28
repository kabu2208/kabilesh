import { getDatabase } from './client';
import type {
  ChecklistItemRow,
  DamageRow,
  DamageSeverity,
  DamageStatus,
  DamageType,
  LedgerEntryRow,
  LedgerKind,
  PhotoRow,
  RoomRow,
  SafetyStatus,
  ShotType,
  TimelineStage,
  UpdateKind,
  UpdateRow,
  VoiceNoteRow,
} from './schema';

function nowIso(): string {
  return new Date().toISOString();
}

export const roomsRepo = {
  async list(): Promise<RoomRow[]> {
    const db = await getDatabase();
    return db.getAllAsync<RoomRow>('SELECT * FROM rooms ORDER BY name ASC');
  },

  async getById(id: number): Promise<RoomRow | null> {
    const db = await getDatabase();
    return db.getFirstAsync<RoomRow>('SELECT * FROM rooms WHERE id = ?', id);
  },

  async create(input: {
    name: string;
    floor?: string | null;
    notes?: string | null;
    safety_status?: SafetyStatus;
  }): Promise<number> {
    const db = await getDatabase();
    const ts = nowIso();
    const res = await db.runAsync(
      `INSERT INTO rooms (name, floor, notes, safety_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      input.name,
      input.floor ?? null,
      input.notes ?? null,
      input.safety_status ?? 'unknown',
      ts,
      ts
    );
    return res.lastInsertRowId;
  },

  async update(
    id: number,
    patch: Partial<{
      name: string;
      floor: string | null;
      notes: string | null;
      safety_status: SafetyStatus;
    }>
  ): Promise<void> {
    const existing = await this.getById(id);
    if (!existing) return;
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE rooms
       SET name = ?, floor = ?, notes = ?, safety_status = ?, updated_at = ?
       WHERE id = ?`,
      patch.name ?? existing.name,
      patch.floor !== undefined ? patch.floor : existing.floor,
      patch.notes !== undefined ? patch.notes : existing.notes,
      patch.safety_status ?? existing.safety_status,
      nowIso(),
      id
    );
  },

  async remove(id: number): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM rooms WHERE id = ?', id);
  },
};

export const damagesRepo = {
  async list(filter?: { room_id?: number; status?: DamageStatus }): Promise<DamageRow[]> {
    const db = await getDatabase();
    if (filter?.room_id !== undefined && filter?.status !== undefined) {
      return db.getAllAsync<DamageRow>(
        'SELECT * FROM damages WHERE room_id = ? AND status = ? ORDER BY created_at DESC',
        filter.room_id,
        filter.status
      );
    }
    if (filter?.room_id !== undefined) {
      return db.getAllAsync<DamageRow>(
        'SELECT * FROM damages WHERE room_id = ? ORDER BY created_at DESC',
        filter.room_id
      );
    }
    if (filter?.status !== undefined) {
      return db.getAllAsync<DamageRow>(
        'SELECT * FROM damages WHERE status = ? ORDER BY created_at DESC',
        filter.status
      );
    }
    return db.getAllAsync<DamageRow>(
      'SELECT * FROM damages ORDER BY created_at DESC'
    );
  },

  async getById(id: number): Promise<DamageRow | null> {
    const db = await getDatabase();
    return db.getFirstAsync<DamageRow>('SELECT * FROM damages WHERE id = ?', id);
  },

  async create(input: {
    room_id?: number | null;
    title: string;
    description?: string | null;
    damage_type?: DamageType | null;
    severity?: DamageSeverity;
    status?: DamageStatus;
  }): Promise<number> {
    const db = await getDatabase();
    const ts = nowIso();
    const res = await db.runAsync(
      `INSERT INTO damages (room_id, title, description, damage_type, severity, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      input.room_id ?? null,
      input.title,
      input.description ?? null,
      input.damage_type ?? null,
      input.severity ?? 'medium',
      input.status ?? 'open',
      ts,
      ts
    );
    return res.lastInsertRowId;
  },

  async update(
    id: number,
    patch: Partial<{
      room_id: number | null;
      title: string;
      description: string | null;
      damage_type: DamageType | null;
      severity: DamageSeverity;
      status: DamageStatus;
    }>
  ): Promise<void> {
    const existing = await this.getById(id);
    if (!existing) return;
    const db = await getDatabase();
    await db.runAsync(
      `UPDATE damages
       SET room_id = ?, title = ?, description = ?, damage_type = ?, severity = ?, status = ?, updated_at = ?
       WHERE id = ?`,
      patch.room_id !== undefined ? patch.room_id : existing.room_id,
      patch.title ?? existing.title,
      patch.description !== undefined ? patch.description : existing.description,
      patch.damage_type !== undefined ? patch.damage_type : existing.damage_type,
      patch.severity ?? existing.severity,
      patch.status ?? existing.status,
      nowIso(),
      id
    );
  },

  async remove(id: number): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM damages WHERE id = ?', id);
  },
};

export const photosRepo = {
  async list(filter?: { damage_id?: number; room_id?: number }): Promise<PhotoRow[]> {
    const db = await getDatabase();
    if (filter?.damage_id !== undefined) {
      return db.getAllAsync<PhotoRow>(
        'SELECT * FROM photos WHERE damage_id = ? ORDER BY taken_at DESC',
        filter.damage_id
      );
    }
    if (filter?.room_id !== undefined) {
      return db.getAllAsync<PhotoRow>(
        'SELECT * FROM photos WHERE room_id = ? ORDER BY taken_at DESC',
        filter.room_id
      );
    }
    return db.getAllAsync<PhotoRow>(
      'SELECT * FROM photos ORDER BY taken_at DESC'
    );
  },

  async create(input: {
    damage_id?: number | null;
    room_id?: number | null;
    uri: string;
    caption?: string | null;
    shot_type?: ShotType | null;
    latitude?: number | null;
    longitude?: number | null;
    sha256?: string | null;
    taken_at?: string;
  }): Promise<number> {
    const db = await getDatabase();
    const ts = nowIso();
    const res = await db.runAsync(
      `INSERT INTO photos (damage_id, room_id, uri, caption, shot_type, latitude, longitude, sha256, taken_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      input.damage_id ?? null,
      input.room_id ?? null,
      input.uri,
      input.caption ?? null,
      input.shot_type ?? null,
      input.latitude ?? null,
      input.longitude ?? null,
      input.sha256 ?? null,
      input.taken_at ?? ts,
      ts
    );
    return res.lastInsertRowId;
  },

  async remove(id: number): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM photos WHERE id = ?', id);
  },
};

export const voiceNotesRepo = {
  async list(filter?: { damage_id?: number; room_id?: number }): Promise<VoiceNoteRow[]> {
    const db = await getDatabase();
    if (filter?.damage_id !== undefined) {
      return db.getAllAsync<VoiceNoteRow>(
        'SELECT * FROM voice_notes WHERE damage_id = ? ORDER BY created_at DESC',
        filter.damage_id
      );
    }
    if (filter?.room_id !== undefined) {
      return db.getAllAsync<VoiceNoteRow>(
        'SELECT * FROM voice_notes WHERE room_id = ? ORDER BY created_at DESC',
        filter.room_id
      );
    }
    return db.getAllAsync<VoiceNoteRow>(
      'SELECT * FROM voice_notes ORDER BY created_at DESC'
    );
  },

  async create(input: {
    damage_id?: number | null;
    room_id?: number | null;
    uri: string;
    duration_ms?: number | null;
  }): Promise<number> {
    const db = await getDatabase();
    const res = await db.runAsync(
      `INSERT INTO voice_notes (damage_id, room_id, uri, duration_ms, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      input.damage_id ?? null,
      input.room_id ?? null,
      input.uri,
      input.duration_ms ?? null,
      nowIso()
    );
    return res.lastInsertRowId;
  },

  async remove(id: number): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM voice_notes WHERE id = ?', id);
  },
};

export const updatesRepo = {
  async list(damageId?: number): Promise<UpdateRow[]> {
    const db = await getDatabase();
    if (damageId !== undefined) {
      return db.getAllAsync<UpdateRow>(
        'SELECT * FROM updates WHERE damage_id = ? ORDER BY created_at DESC',
        damageId
      );
    }
    return db.getAllAsync<UpdateRow>(
      'SELECT * FROM updates ORDER BY created_at DESC'
    );
  },

  async create(input: {
    damage_id?: number | null;
    kind?: UpdateKind;
    stage?: TimelineStage | null;
    body: string;
    cost_inr?: number | null;
    photo_uri?: string | null;
  }): Promise<number> {
    const db = await getDatabase();
    const res = await db.runAsync(
      `INSERT INTO updates (damage_id, kind, stage, body, cost_inr, photo_uri, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      input.damage_id ?? null,
      input.kind ?? 'note',
      input.stage ?? null,
      input.body,
      input.cost_inr ?? null,
      input.photo_uri ?? null,
      nowIso()
    );
    return res.lastInsertRowId;
  },

  async remove(id: number): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM updates WHERE id = ?', id);
  },
};

export const ledgerRepo = {
  async list(filter?: { kind?: LedgerKind; damage_id?: number }): Promise<LedgerEntryRow[]> {
    const db = await getDatabase();
    if (filter?.kind !== undefined) {
      return db.getAllAsync<LedgerEntryRow>(
        'SELECT * FROM ledger_entries WHERE kind = ? ORDER BY created_at DESC',
        filter.kind
      );
    }
    if (filter?.damage_id !== undefined) {
      return db.getAllAsync<LedgerEntryRow>(
        'SELECT * FROM ledger_entries WHERE damage_id = ? ORDER BY created_at DESC',
        filter.damage_id
      );
    }
    return db.getAllAsync<LedgerEntryRow>(
      'SELECT * FROM ledger_entries ORDER BY created_at DESC'
    );
  },

  async create(input: {
    damage_id?: number | null;
    room_id?: number | null;
    kind: LedgerKind;
    amount_inr: number;
    note?: string | null;
  }): Promise<number> {
    const db = await getDatabase();
    const res = await db.runAsync(
      `INSERT INTO ledger_entries (damage_id, room_id, kind, amount_inr, note, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      input.damage_id ?? null,
      input.room_id ?? null,
      input.kind,
      input.amount_inr,
      input.note ?? null,
      nowIso()
    );
    return res.lastInsertRowId;
  },

  async remove(id: number): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM ledger_entries WHERE id = ?', id);
  },
};

export const checklistRepo = {
  async list(roomId?: number): Promise<ChecklistItemRow[]> {
    const db = await getDatabase();
    if (roomId !== undefined) {
      return db.getAllAsync<ChecklistItemRow>(
        'SELECT * FROM checklist_items WHERE room_id = ? ORDER BY is_done ASC, sort_order ASC, id ASC',
        roomId
      );
    }
    return db.getAllAsync<ChecklistItemRow>(
      'SELECT * FROM checklist_items ORDER BY is_done ASC, sort_order ASC, id ASC'
    );
  },

  async create(input: {
    room_id?: number | null;
    title: string;
    category?: string | null;
    sort_order?: number;
    expiry_date?: string | null;
    reminder_id?: string | null;
  }): Promise<number> {
    const db = await getDatabase();
    const ts = nowIso();
    const res = await db.runAsync(
      `INSERT INTO checklist_items (room_id, title, category, is_done, sort_order, expiry_date, reminder_id, created_at, updated_at)
       VALUES (?, ?, ?, 0, ?, ?, ?, ?, ?)`,
      input.room_id ?? null,
      input.title,
      input.category ?? null,
      input.sort_order ?? 0,
      input.expiry_date ?? null,
      input.reminder_id ?? null,
      ts,
      ts
    );
    return res.lastInsertRowId;
  },

  async setDone(id: number, isDone: boolean): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE checklist_items SET is_done = ?, updated_at = ? WHERE id = ?',
      isDone ? 1 : 0,
      nowIso(),
      id
    );
  },

  async setExpiryAndReminder(
    id: number,
    expiryDate: string | null,
    reminderId: string | null
  ): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE checklist_items SET expiry_date = ?, reminder_id = ?, updated_at = ? WHERE id = ?',
      expiryDate,
      reminderId,
      nowIso(),
      id
    );
  },

  async remove(id: number): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM checklist_items WHERE id = ?', id);
  },
};

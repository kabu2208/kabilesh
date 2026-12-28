import type {
  DamageRow,
  LedgerEntryRow,
  RoomRow,
  UpdateRow,
} from '@/db';

const daysAgoIso = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

export const DEMO_ROOMS: readonly RoomRow[] = [
  { id: 101, name: 'Living Room (Demo)', floor: 'Ground', notes: 'Water rose 1.5 ft', safety_status: 'hazard', created_at: daysAgoIso(6), updated_at: daysAgoIso(1) },
  { id: 102, name: 'Kitchen (Demo)', floor: 'Ground', notes: 'Wet lower cabinets', safety_status: 'unknown', created_at: daysAgoIso(6), updated_at: daysAgoIso(2) },
  { id: 103, name: 'Bedroom (Demo)', floor: 'First', notes: 'Dry floor, ceiling stain', safety_status: 'safe', created_at: daysAgoIso(6), updated_at: daysAgoIso(3) },
  { id: 104, name: 'Electrical Panel (Demo)', floor: 'Ground', notes: 'Do not energize until inspected', safety_status: 'hazard', created_at: daysAgoIso(6), updated_at: daysAgoIso(1) },
];

export const DEMO_DAMAGES: readonly DamageRow[] = [
  {
    id: 201,
    room_id: 104,
    title: 'Flooded Main Electrical Panel',
    description: 'Water entered junction box during night surge.',
    damage_type: 'electrical',
    severity: 'critical',
    status: 'open',
    created_at: daysAgoIso(6),
    updated_at: daysAgoIso(1),
  },
  {
    id: 202,
    room_id: 101,
    title: 'Soaked Plaster & Wall Dampness',
    description: 'Lower 2 ft of south wall soaked from floodwater.',
    damage_type: 'water',
    severity: 'high',
    status: 'in_progress',
    created_at: daysAgoIso(5),
    updated_at: daysAgoIso(1),
  },
  {
    id: 203,
    room_id: 102,
    title: 'Warped Lower Cabinets',
    description: 'Particle-board doors swollen after 12h submersion.',
    damage_type: 'water',
    severity: 'medium',
    status: 'open',
    created_at: daysAgoIso(4),
    updated_at: daysAgoIso(2),
  },
  {
    id: 204,
    room_id: 103,
    title: 'Window Seal Leak',
    description: 'Minor seepage fixed with waterproof silicone.',
    damage_type: 'glass',
    severity: 'low',
    status: 'resolved',
    created_at: daysAgoIso(6),
    updated_at: daysAgoIso(2),
  },
];

export const DEMO_UPDATES: readonly UpdateRow[] = [
  {
    id: 301,
    damage_id: 201,
    kind: 'inspection',
    stage: 'inspected',
    body: 'Electrician warned breaker must stay off until fully dry.',
    cost_inr: 1500,
    photo_uri: null,
    created_at: daysAgoIso(2),
  },
  {
    id: 302,
    damage_id: 202,
    kind: 'status_change',
    stage: 'repair_started',
    body: 'Started dehumidifying and scraping loose plaster.',
    cost_inr: 8500,
    photo_uri: null,
    created_at: daysAgoIso(1),
  },
  {
    id: 303,
    damage_id: 204,
    kind: 'status_change',
    stage: 'fixed',
    body: 'Resealed window frame; no leaks during rain test.',
    cost_inr: 2200,
    photo_uri: null,
    created_at: daysAgoIso(2),
  },
];

export const DEMO_LEDGER: readonly LedgerEntryRow[] = [
  { id: 401, damage_id: 201, room_id: 104, kind: 'loss', amount_inr: 45000, note: 'Damaged inverter & wiring', created_at: daysAgoIso(5) },
  { id: 402, damage_id: 202, room_id: 101, kind: 'repair', amount_inr: 8500, note: 'Plaster drying & labor', created_at: daysAgoIso(1) },
  { id: 403, damage_id: null, room_id: null, kind: 'relief', amount_inr: 15000, note: 'Interim flood relief received', created_at: daysAgoIso(2) },
];

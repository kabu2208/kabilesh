import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import JSZip from 'jszip';
import { Platform } from 'react-native';

import type {
  ChecklistItemRow,
  DamageRow,
  LedgerEntryRow,
  PhotoRow,
  RoomRow,
  UpdateRow,
  VoiceNoteRow,
} from '@/db';
import { computeRecoveryScore, formatInr } from '@/utils/recovery';

export interface AppBackupPayload {
  schemaVersion: number;
  exportedAt: string;
  rooms: readonly RoomRow[];
  damages: readonly DamageRow[];
  photos: readonly PhotoRow[];
  updates: readonly UpdateRow[];
  ledger: readonly LedgerEntryRow[];
  voiceNotes: readonly VoiceNoteRow[];
  checklist?: readonly ChecklistItemRow[];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function generateAndShareClaimPdf(data: AppBackupPayload): Promise<string> {
  const score = computeRecoveryScore(data.damages);
  const totals = data.ledger.reduce(
    (acc, e) => {
      if (e.kind === 'loss') acc.losses += e.amount_inr;
      else if (e.kind === 'repair') acc.repairs += e.amount_inr;
      else acc.relief += e.amount_inr;
      return acc;
    },
    { losses: 0, repairs: 0, relief: 0 }
  );

  const roomsHtml = data.rooms
    .map((room) => {
      const roomDamages = data.damages.filter((d) => d.room_id === room.id);
      const roomPhotos = data.photos.filter((p) => p.room_id === room.id);

      const damagesHtml = roomDamages.length
        ? roomDamages
            .map((d) => {
              const timeline = data.updates
                .filter((u) => u.damage_id === d.id)
                .map(
                  (u) =>
                    `<li><strong>${escapeHtml((u.stage ?? u.kind).toUpperCase())}</strong> (${escapeHtml(new Date(u.created_at).toLocaleString())}): ${escapeHtml(u.body)}${u.cost_inr ? ` — <strong>${escapeHtml(formatInr(u.cost_inr))}</strong>` : ''}</li>`
                )
                .join('');
              return `<div class="damage">
                <h4>${escapeHtml(d.title)} (${escapeHtml(d.severity)} · ${escapeHtml(d.status)})</h4>
                ${d.description ? `<p>${escapeHtml(d.description)}</p>` : ''}
                ${timeline ? `<ul>${timeline}</ul>` : '<p class="muted">No timeline updates.</p>'}
              </div>`;
            })
            .join('')
        : '<p class="muted">No recorded damages in this room.</p>';

      const photosHtml = roomPhotos.length
        ? `<div class="photos">${roomPhotos
            .map(
              (p) =>
                `<div class="photo">
                  <div class="meta"><strong>${escapeHtml((p.shot_type ?? 'photo').toUpperCase())}</strong> · ${escapeHtml(new Date(p.taken_at).toLocaleString())}</div>
                  <div class="meta">SHA-256: ${escapeHtml(p.sha256 ? p.sha256.slice(0, 24) : 'n/a')}</div>
                  ${p.latitude !== null && p.longitude !== null ? `<div class="meta">GPS: ${p.latitude.toFixed(5)}, ${p.longitude.toFixed(5)}</div>` : ''}
                </div>`
            )
            .join('')}</div>`
        : '';

      return `<section class="room">
        <h3>${escapeHtml(room.name)}</h3>
        ${damagesHtml}
        ${photosHtml}
      </section>`;
    })
    .join('');

  const html = `<!doctype html>
  <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: system-ui, -apple-system, sans-serif; padding: 24px; color: #0f172a; }
        h1 { color: #ea580c; margin-bottom: 4px; }
        .summary { background: #f4f6f9; border: 2px solid #c7d0dc; padding: 14px; border-radius: 10px; margin: 16px 0; }
        .room { border-top: 2px solid #c7d0dc; padding-top: 12px; margin-top: 16px; }
        .damage { margin: 8px 0; padding: 10px; background: #fff; border: 1px solid #c7d0dc; border-radius: 8px; }
        .photo { font-size: 12px; background: #f8fafc; padding: 6px; border: 1px solid #e2e8f0; margin-top: 4px; }
        .muted { color: #64748b; font-size: 13px; }
      </style>
    </head>
    <body>
      <h1>Slate Signal — Claim-Ready Damage Report</h1>
      <p class="muted">Generated: ${escapeHtml(new Date().toLocaleString())}</p>
      <div class="summary">
        <strong>Recovery Score:</strong> ${score.percentage}% (weighted by severity 1/2/3)<br />
        <strong>Counts:</strong> Open ${score.openCount} · In Repair ${score.inRepairCount} · Fixed ${score.fixedCount} · Severe ${score.severeCount}<br />
        <strong>Rupee Ledger:</strong> Losses ${escapeHtml(formatInr(totals.losses))} · Repair Spend ${escapeHtml(formatInr(totals.repairs))} · Relief/Claim ${escapeHtml(formatInr(totals.relief))}
      </div>
      ${roomsHtml}
    </body>
  </html>`;

  const { uri } = await Print.printToFileAsync({ html });
  if (Platform.OS !== 'web' && (await Sharing.isAvailableAsync())) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Share Claim-Ready Damage Report PDF',
    });
  }
  return uri;
}

export function makeBackupFilename(timestampMs: number = Date.now()): string {
  const iso = new Date(timestampMs).toISOString().replace(/[:.]/g, '-');
  return `slate-signal-backup-${iso}.zip`;
}

export async function exportBackupZip(data: AppBackupPayload): Promise<string> {
  const zip = new JSZip();
  zip.file('data.json', JSON.stringify(data, null, 2));

  // Bundle local photo files when available on native devices.
  if (Platform.OS !== 'web') {
    const photosFolder = zip.folder('photos');
    for (const photo of data.photos) {
      if (!photo.uri || !photosFolder) continue;
      try {
        const src = new File(photo.uri);
        if (src.exists) {
          const base64 = await src.base64();
          photosFolder.file(`photo_${photo.id}.jpg`, base64, { base64: true });
        }
      } catch {
        // Skip unreadable or remote demo photo URIs gracefully.
      }
    }
  }

  const base64Zip = await zip.generateAsync({ type: 'base64' });
  const filename = makeBackupFilename();
  const target = new File(Paths.cache, filename);
  target.create({ overwrite: true });
  target.write(base64Zip, { encoding: 'base64' });

  if (Platform.OS !== 'web' && (await Sharing.isAvailableAsync())) {
    await Sharing.shareAsync(target.uri, {
      mimeType: 'application/zip',
      dialogTitle: 'Export Slate Signal Backup (.zip)',
    });
  }
  return target.uri;
}

export async function pickAndParseBackupZip(): Promise<AppBackupPayload | null> {
  const picked = await DocumentPicker.getDocumentAsync({
    type: ['application/zip', 'application/x-zip-compressed', '*/*'],
    copyToCacheDirectory: true,
  });
  if (picked.canceled || !picked.assets?.[0]?.uri) {
    return null;
  }

  const file = new File(picked.assets[0].uri);
  const base64 = await file.base64();
  const zip = await JSZip.loadAsync(base64, { base64: true });
  const dataEntry = zip.file('data.json');
  if (!dataEntry) {
    throw new Error('Backup zip is missing data.json');
  }
  const rawJson = await dataEntry.async('string');
  const parsed = JSON.parse(rawJson) as AppBackupPayload;
  if (!Array.isArray(parsed.rooms) || !Array.isArray(parsed.damages)) {
    throw new Error('Invalid backup data format');
  }
  return parsed;
}

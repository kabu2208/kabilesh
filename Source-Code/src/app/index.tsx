import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/action-button';
import { BeforeAfterSlider } from '@/components/before-after-slider';
import { CallHelpModal } from '@/components/call-help-modal';
import { DamageCaptureModal } from '@/components/damage-capture-modal';
import { DamageLogModal } from '@/components/damage-log-modal';
import { DamageTimelineSection } from '@/components/damage-timeline-section';
import { DisasterGuidesSection } from '@/components/disaster-guides-section';
import { GoBagChecklist } from '@/components/go-bag-checklist';
import { HouseMapSection } from '@/components/house-map-section';
import { RecoverySummarySection } from '@/components/recovery-summary-section';
import { RupeeLedgerSection } from '@/components/rupee-ledger-section';
import { SafetyCheckModal } from '@/components/safety-check-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ToolsPanel } from '@/components/tools-panel';
import { VoiceNotesSection } from '@/components/voice-notes-section';
import {
  BottomTabInset,
  MaxContentWidth,
  Radii,
  Spacing,
  TouchTarget,
} from '@/constants/theme';
import {
  DEMO_DAMAGES,
  DEMO_LEDGER,
  DEMO_ROOMS,
  DEMO_UPDATES,
} from '@/data/demo-flooded-house';
import {
  CURRENT_SCHEMA_VERSION,
  damagesRepo,
  ledgerRepo,
  photosRepo,
  roomsRepo,
  updatesRepo,
  voiceNotesRepo,
  type DamageRow,
  type DamageSeverity,
  type DamageType,
  type LedgerEntryRow,
  type LedgerKind,
  type PhotoRow,
  type RoomRow,
  type ShotType,
  type TimelineStage,
  type UpdateRow,
  type VoiceNoteRow,
} from '@/db';
import { useAppLock } from '@/hooks/app-lock';
import { useI18n } from '@/hooks/i18n';
import { useSafetyState } from '@/hooks/safety-state';
import {
  useThemePreference,
  type ThemePreference,
} from '@/hooks/theme-preference';
import { useTheme } from '@/hooks/use-theme';
import type { AppBackupPayload } from '@/utils/claim-export';

type HomeMode = 'calm' | 'crisis';

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const DEFAULT_ROOMS = [
  { name: 'Living Room', floor: 'Ground' },
  { name: 'Kitchen', floor: 'Ground' },
  { name: 'Master Bedroom', floor: 'First' },
  { name: 'Bathroom', floor: 'First' },
  { name: 'Balcony', floor: 'First' },
  { name: 'Garage', floor: 'Ground' },
] as const;

function makeMemoryRooms(): RoomRow[] {
  const ts = new Date().toISOString();
  return DEFAULT_ROOMS.map((room, idx) => ({
    id: idx + 1,
    name: room.name,
    floor: room.floor,
    notes: null,
    safety_status: 'unknown',
    created_at: ts,
    updated_at: ts,
  }));
}

export default function HomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { t } = useI18n();
  const { preference, scheme, setPreference } = useThemePreference();
  const { isEnabled: lockEnabled, isLocked, emergencyBypass } = useAppLock();
  const { hasHazard, isCaptureBlocked } = useSafetyState();

  const [homeMode, setHomeMode] = useState<HomeMode>('calm');
  const [demoMode, setDemoMode] = useState(false);
  const [safetyVisible, setSafetyVisible] = useState(false);
  const [callHelpVisible, setCallHelpVisible] = useState(false);
  const [captureVisible, setCaptureVisible] = useState(false);
  const [damageLogVisible, setDamageLogVisible] = useState(false);

  const [rooms, setRooms] = useState<RoomRow[]>(() => makeMemoryRooms());
  const [damages, setDamages] = useState<DamageRow[]>([]);
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [updates, setUpdates] = useState<UpdateRow[]>([]);
  const [ledger, setLedger] = useState<LedgerEntryRow[]>([]);
  const [voiceNotes, setVoiceNotes] = useState<VoiceNoteRow[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(1);
  const [usingMemoryFallback, setUsingMemoryFallback] = useState(
    Platform.OS === 'web'
  );
  const [tapCount, setTapCount] = useState(0);

  const safetyOnly = lockEnabled && isLocked && emergencyBypass;
  const isCrisis = safetyOnly || homeMode === 'crisis';

  const activeRooms = demoMode ? [...DEMO_ROOMS] : rooms;
  const activeDamages = demoMode ? [...DEMO_DAMAGES] : damages;
  const activeUpdates = demoMode ? [...DEMO_UPDATES] : updates;
  const activeLedger = demoMode ? [...DEMO_LEDGER] : ledger;
  const selectedRoom =
    activeRooms.find((r) => r.id === selectedRoomId) ?? activeRooms[0] ?? null;

  const loadWorkspaceData = useCallback(async () => {
    if (Platform.OS === 'web') {
      setUsingMemoryFallback(true);
      return;
    }
    try {
      let roomRows = await roomsRepo.list();
      if (roomRows.length === 0) {
        for (const r of DEFAULT_ROOMS) {
          await roomsRepo.create({ name: r.name, floor: r.floor });
        }
        roomRows = await roomsRepo.list();
      }
      const [damageRows, photoRows, updateRows, ledgerRows, noteRows] =
        await Promise.all([
          damagesRepo.list(),
          photosRepo.list(),
          updatesRepo.list(),
          ledgerRepo.list(),
          voiceNotesRepo.list(),
        ]);
      setRooms(roomRows);
      setDamages(damageRows);
      setPhotos(photoRows);
      setUpdates(updateRows);
      setLedger(ledgerRows);
      setVoiceNotes(noteRows);
      setSelectedRoomId((prev) => prev ?? roomRows[0]?.id ?? null);
      setUsingMemoryFallback(false);
    } catch {
      setUsingMemoryFallback(true);
    }
  }, []);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  const handleSaveDamage = async (input: {
    room_id: number | null;
    title: string;
    description: string;
    damage_type: DamageType;
    severity: DamageSeverity;
  }) => {
    if (demoMode) {
      Alert.alert('Demo Mode', 'Exit Demo Mode to save real damage entries.');
      return;
    }
    if (!usingMemoryFallback) {
      const damageId = await damagesRepo.create({
        room_id: input.room_id,
        title: input.title,
        description: input.description || null,
        damage_type: input.damage_type,
        severity: input.severity,
        status: 'open',
      });
      await updatesRepo.create({
        damage_id: damageId,
        kind: 'status_change',
        stage: 'found',
        body: `Logged ${input.severity} damage: ${input.title}`,
      });
      await loadWorkspaceData();
      return;
    }
    const ts = new Date().toISOString();
    const id = Date.now();
    setDamages((prev) => [
      {
        id,
        room_id: input.room_id,
        title: input.title,
        description: input.description || null,
        damage_type: input.damage_type,
        severity: input.severity,
        status: 'open',
        created_at: ts,
        updated_at: ts,
      },
      ...prev,
    ]);
    setUpdates((prev) => [
      {
        id: id + 1,
        damage_id: id,
        kind: 'status_change',
        stage: 'found',
        body: `Logged ${input.severity} damage: ${input.title}`,
        cost_inr: null,
        photo_uri: null,
        created_at: ts,
      },
      ...prev,
    ]);
  };

  const handleAddTimelineUpdate = async (input: {
    damage_id: number;
    stage: TimelineStage;
    body: string;
    cost_inr: number | null;
    photo_uri: string | null;
  }) => {
    if (demoMode) {
      Alert.alert('Demo Mode', 'Exit Demo Mode to modify real timelines.');
      return;
    }
    const nextStatus =
      input.stage === 'fixed'
        ? 'resolved'
        : input.stage === 'repair_started'
          ? 'in_progress'
          : 'open';

    if (!usingMemoryFallback) {
      await updatesRepo.create({
        damage_id: input.damage_id,
        kind: 'status_change',
        stage: input.stage,
        body: input.body,
        cost_inr: input.cost_inr,
        photo_uri: input.photo_uri,
      });
      await damagesRepo.update(input.damage_id, { status: nextStatus });
      if (input.cost_inr && input.cost_inr > 0) {
        await ledgerRepo.create({
          damage_id: input.damage_id,
          kind: 'repair',
          amount_inr: input.cost_inr,
          note: input.body,
        });
      }
      await loadWorkspaceData();
      return;
    }
    const ts = new Date().toISOString();
    setUpdates((prev) => [
      {
        id: Date.now(),
        damage_id: input.damage_id,
        kind: 'status_change',
        stage: input.stage,
        body: input.body,
        cost_inr: input.cost_inr,
        photo_uri: input.photo_uri,
        created_at: ts,
      },
      ...prev,
    ]);
    setDamages((prev) =>
      prev.map((d) =>
        d.id === input.damage_id
          ? { ...d, status: nextStatus, updated_at: ts }
          : d
      )
    );
  };

  const handleAddLedger = async (input: {
    kind: LedgerKind;
    amount_inr: number;
    note: string;
  }) => {
    if (demoMode) {
      Alert.alert('Demo Mode', 'Exit Demo Mode to edit your real ledger.');
      return;
    }
    if (!usingMemoryFallback) {
      await ledgerRepo.create(input);
      await loadWorkspaceData();
      return;
    }
    setLedger((prev) => [
      {
        id: Date.now(),
        damage_id: null,
        room_id: null,
        kind: input.kind,
        amount_inr: input.amount_inr,
        note: input.note,
        created_at: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleDeleteLedger = async (id: number) => {
    if (demoMode) return;
    if (!usingMemoryFallback) {
      await ledgerRepo.remove(id);
      await loadWorkspaceData();
      return;
    }
    setLedger((prev) => prev.filter((e) => e.id !== id));
  };

  const handleAddRoom = async (name: string) => {
    if (demoMode) {
      Alert.alert('Demo Mode', 'Exit Demo Mode to add your own rooms.');
      return;
    }
    if (!usingMemoryFallback) {
      const id = await roomsRepo.create({ name, floor: 'Custom' });
      await loadWorkspaceData();
      setSelectedRoomId(id);
      return;
    }
    const ts = new Date().toISOString();
    const id = Date.now();
    setRooms((prev) => [
      ...prev,
      {
        id,
        name,
        floor: 'Custom',
        notes: null,
        safety_status: 'unknown',
        created_at: ts,
        updated_at: ts,
      },
    ]);
    setSelectedRoomId(id);
  };

  const handleSavePhoto = async (input: {
    room_id: number | null;
    uri: string;
    shot_type: ShotType;
    caption: string;
    latitude: number | null;
    longitude: number | null;
    sha256: string;
    taken_at: string;
  }) => {
    if (demoMode) {
      Alert.alert('Demo Mode', 'Exit Demo Mode to save real photos.');
      return;
    }
    if (!usingMemoryFallback) {
      await photosRepo.create({
        room_id: input.room_id,
        uri: input.uri,
        shot_type: input.shot_type,
        caption: input.caption,
        latitude: input.latitude,
        longitude: input.longitude,
        sha256: input.sha256,
        taken_at: input.taken_at,
      });
      await loadWorkspaceData();
      return;
    }
    const ts = new Date().toISOString();
    setPhotos((prev) => [
      {
        id: Date.now(),
        damage_id: null,
        room_id: input.room_id,
        uri: input.uri,
        caption: input.caption,
        shot_type: input.shot_type,
        latitude: input.latitude,
        longitude: input.longitude,
        sha256: input.sha256,
        taken_at: input.taken_at,
        created_at: ts,
      },
      ...prev,
    ]);
  };

  const handleAddVoiceNote = async (input: {
    room_id: number | null;
    uri: string;
    duration_ms: number | null;
  }) => {
    if (demoMode) return;
    if (!usingMemoryFallback) {
      await voiceNotesRepo.create({
        room_id: input.room_id,
        uri: input.uri,
        duration_ms: input.duration_ms,
      });
      await loadWorkspaceData();
      return;
    }
    setVoiceNotes((prev) => [
      {
        id: Date.now(),
        damage_id: null,
        room_id: input.room_id,
        uri: input.uri,
        duration_ms: input.duration_ms,
        created_at: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleDeleteVoiceNote = async (id: number) => {
    if (demoMode) return;
    if (!usingMemoryFallback) {
      await voiceNotesRepo.remove(id);
      await loadWorkspaceData();
      return;
    }
    setVoiceNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const handleRestoreBackup = async (backup: AppBackupPayload) => {
    setDemoMode(false);
    setRooms([...backup.rooms]);
    setDamages([...backup.damages]);
    setPhotos([...(backup.photos ?? [])]);
    setUpdates([...(backup.updates ?? [])]);
    setLedger([...(backup.ledger ?? [])]);
    setVoiceNotes([...(backup.voiceNotes ?? [])]);
    Alert.alert(
      'Backup Restored',
      `Loaded ${backup.rooms.length} rooms and ${backup.damages.length} damages.`
    );
  };

  const backupPayload: AppBackupPayload = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    rooms: activeRooms,
    damages: activeDamages,
    photos,
    updates: activeUpdates,
    ledger: activeLedger,
    voiceNotes,
  };

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            isCrisis && styles.crisisScrollContent,
          ]}
          showsVerticalScrollIndicator={false}>
          <View style={styles.content}>
            {demoMode && (
              <View
                style={[
                  styles.demoBanner,
                  {
                    backgroundColor: theme.accent,
                    borderColor: theme.accentPressed,
                  },
                ]}>
                <ThemedText
                  type="smallBold"
                  style={{ color: theme.accentText, textAlign: 'center' }}>
                  {t.demoModeBanner}
                </ThemedText>
              </View>
            )}

            {!safetyOnly && (
              <View
                style={[
                  styles.toggleBar,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <ActionButton
                  label={t.calm}
                  variant={!isCrisis ? 'secondary' : 'outline'}
                  selected={!isCrisis}
                  onPress={() => setHomeMode('calm')}
                  style={styles.toggleButton}
                />
                <ActionButton
                  label={t.crisis}
                  variant={isCrisis ? 'primary' : 'outline'}
                  selected={isCrisis}
                  onPress={() => setHomeMode('crisis')}
                  style={styles.toggleButton}
                />
              </View>
            )}

            {isCrisis ? (
              <View style={styles.crisisActions}>
                {hasHazard && (
                  <View
                    style={[
                      styles.hazardBanner,
                      {
                        backgroundColor: theme.accentSoft,
                        borderColor: theme.accent,
                      },
                    ]}>
                    <ThemedText type="title" style={{ color: theme.accent }}>
                      {t.doNotEnter}
                    </ThemedText>
                    <ThemedText type="defaultBold">
                      {t.doNotEnterSub}
                    </ThemedText>
                  </View>
                )}

                <ActionButton
                  label={t.amISafe}
                  variant="secondary"
                  onPress={() => setSafetyVisible(true)}
                  style={styles.crisisButton}
                />
                <ActionButton
                  label={isCaptureBlocked ? t.captureBlocked : t.captureDamage}
                  variant="secondary"
                  disabled={isCaptureBlocked}
                  onPress={() => setCaptureVisible(true)}
                  style={styles.crisisButton}
                />
                <ActionButton
                  label={t.callHelp}
                  variant="primary"
                  onPress={() => setCallHelpVisible(true)}
                  style={styles.crisisButton}
                />
              </View>
            ) : (
              <>
                <View
                  style={[
                    styles.heroCard,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}>
                  <View
                    style={[
                      styles.badge,
                      { backgroundColor: theme.accentSoft },
                    ]}>
                    <ThemedText type="smallBold" style={{ color: theme.accent }}>
                      {scheme.toUpperCase()} MODE ACTIVE
                    </ThemedText>
                  </View>

                  <ThemedText type="title">Slate Signal</ThemedText>

                  <ThemedText type="default" themeColor="textSecondary">
                    High-contrast deep slate and signal orange starter built
                    with Expo Router, large text, and 56px minimum touch
                    targets.
                  </ThemedText>

                  <View style={styles.metricsRow}>
                    <View
                      style={[
                        styles.metricBox,
                        { backgroundColor: theme.backgroundElement },
                      ]}>
                      <ThemedText
                        type="subtitle"
                        style={{ color: theme.accent }}>
                        56px
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        Min touch target
                      </ThemedText>
                    </View>

                    <View
                      style={[
                        styles.metricBox,
                        { backgroundColor: theme.backgroundElement },
                      ]}>
                      <ThemedText
                        type="subtitle"
                        style={{ color: theme.accent }}>
                        18px
                      </ThemedText>
                      <ThemedText type="small" themeColor="textSecondary">
                        Base body text
                      </ThemedText>
                    </View>
                  </View>
                </View>

                <RecoverySummarySection
                  damages={activeDamages}
                  ledger={activeLedger}
                  updates={activeUpdates}
                />

                <ToolsPanel
                  payload={backupPayload}
                  demoMode={demoMode}
                  onToggleDemoMode={(next) => {
                    setDemoMode(next);
                    setSelectedRoomId(next ? DEMO_ROOMS[0].id : rooms[0]?.id ?? 1);
                  }}
                  onRestoreBackup={handleRestoreBackup}
                />

                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}>
                  <ThemedText type="subtitle">Appearance</ThemedText>
                  <View style={styles.modeRow}>
                    {THEME_OPTIONS.map((option) => (
                      <ActionButton
                        key={option.value}
                        label={option.label}
                        variant="secondary"
                        selected={preference === option.value}
                        onPress={() => setPreference(option.value)}
                        style={styles.modeButton}
                      />
                    ))}
                  </View>
                </View>

                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}>
                  <ThemedText type="subtitle">Quick Actions</ThemedText>
                  <ThemedText type="default" themeColor="textSecondary">
                    Every button below meets the {TouchTarget.minHeight}px
                    minimum height. Taps recorded: {tapCount}.
                  </ThemedText>

                  <View style={styles.actionsStack}>
                    <ActionButton
                      label="Call Help & Family SMS (112 / 101 / 108 / 1078)"
                      variant="primary"
                      onPress={() => setCallHelpVisible(true)}
                    />
                    <ActionButton
                      label={
                        isCaptureBlocked
                          ? '3-Shot Camera (Blocked by Hazard)'
                          : 'Open 3-Shot Damage Camera'
                      }
                      variant="secondary"
                      disabled={isCaptureBlocked}
                      onPress={() => setCaptureVisible(true)}
                    />
                    <ActionButton
                      label="Log Damage (Icon Tiles)"
                      variant="outline"
                      onPress={() => setDamageLogVisible(true)}
                    />
                    <ActionButton
                      label="Inspect Theme & Security"
                      variant="outline"
                      onPress={() => router.push('/explore')}
                    />
                    <ActionButton
                      label="Primary Signal Counter"
                      variant="secondary"
                      onPress={() => setTapCount((count) => count + 1)}
                    />
                  </View>
                </View>

                <HouseMapSection
                  rooms={activeRooms}
                  damages={activeDamages}
                  selectedRoomId={selectedRoom?.id ?? null}
                  onSelectRoom={(room) => setSelectedRoomId(room.id)}
                  onLogDamageForRoom={(room) => {
                    setSelectedRoomId(room.id);
                    setDamageLogVisible(true);
                  }}
                  onAddRoom={handleAddRoom}
                />

                <DamageTimelineSection
                  damages={activeDamages}
                  updates={activeUpdates}
                  photos={photos}
                  onAddUpdate={handleAddTimelineUpdate}
                />

                <BeforeAfterSlider photos={photos} />

                <RupeeLedgerSection
                  entries={activeLedger}
                  onAddEntry={handleAddLedger}
                  onDeleteEntry={handleDeleteLedger}
                />

                <VoiceNotesSection
                  notes={voiceNotes}
                  roomId={selectedRoom?.id ?? null}
                  onAddNote={handleAddVoiceNote}
                  onDeleteNote={handleDeleteVoiceNote}
                />

                <DisasterGuidesSection />

                <GoBagChecklist />
              </>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>

      <SafetyCheckModal
        visible={safetyVisible}
        onClose={() => setSafetyVisible(false)}
        onCallHelp={() => {
          setSafetyVisible(false);
          setCallHelpVisible(true);
        }}
      />

      <CallHelpModal
        visible={callHelpVisible}
        onClose={() => setCallHelpVisible(false)}
      />

      <DamageCaptureModal
        visible={captureVisible}
        roomId={selectedRoom?.id ?? null}
        roomName={selectedRoom?.name ?? null}
        existingPhotos={photos}
        isBlocked={isCaptureBlocked}
        onClose={() => setCaptureVisible(false)}
        onSavePhoto={handleSavePhoto}
      />

      <DamageLogModal
        visible={damageLogVisible}
        rooms={activeRooms}
        initialRoomId={selectedRoom?.id ?? null}
        onClose={() => setDamageLogVisible(false)}
        onSave={handleSaveDamage}
        onOpenCamera={() => setCaptureVisible(true)}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.six,
    alignItems: 'center',
  },
  crisisScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.four,
  },
  demoBanner: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radii.md,
    borderWidth: 2,
  },
  toggleBar: {
    flexDirection: 'row',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: Radii.lg,
    borderWidth: 2,
  },
  toggleButton: {
    flex: 1,
  },
  crisisActions: {
    gap: Spacing.four,
  },
  hazardBanner: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 3,
    gap: Spacing.two,
  },
  crisisButton: {
    minHeight: 72,
  },
  heroCard: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 2,
    gap: Spacing.three,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radii.pill,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: Spacing.three,
    marginTop: Spacing.one,
  },
  metricBox: {
    flex: 1,
    padding: Spacing.three,
    borderRadius: Radii.md,
    gap: Spacing.one,
  },
  card: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 2,
    gap: Spacing.three,
  },
  modeRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  modeButton: {
    flex: 1,
    minWidth: 92,
  },
  actionsStack: {
    gap: Spacing.three,
  },
});

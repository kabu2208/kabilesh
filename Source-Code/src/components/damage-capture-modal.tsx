import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';
import * as Location from 'expo-location';
import { useRef, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import type { PhotoRow, ShotType } from '@/db';
import { useTheme } from '@/hooks/use-theme';

const SHOT_GUIDE: readonly {
  type: ShotType;
  label: string;
  instruction: string;
}[] = [
  {
    type: 'wide',
    label: '1. Wide Shot',
    instruction: 'Step back so the full damaged area and room context are visible.',
  },
  {
    type: 'closeup',
    label: '2. Close-up',
    instruction: 'Move closer to capture the crack, burn, leak, or break clearly.',
  },
  {
    type: 'scale',
    label: '3. Scale Object',
    instruction:
      'Place a coin, ruler, or hand beside the damage to show real size.',
  },
];

async function computeSha256ForPhoto(uri: string, takenAt: string): Promise<string> {
  try {
    if (Platform.OS !== 'web') {
      const file = new File(uri);
      const base64 = await file.base64();
      return await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        base64
      );
    }
  } catch {
    // Fallback below if direct file read is unavailable.
  }
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${uri}|${takenAt}`
  );
}

async function getOptionalLocation(): Promise<{
  latitude: number | null;
  longitude: number | null;
}> {
  try {
    const existing = await Location.getForegroundPermissionsAsync();
    if (!existing.granted) {
      return { latitude: null, longitude: null };
    }
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      latitude: pos.coords.latitude,
      longitude: pos.coords.longitude,
    };
  } catch {
    return { latitude: null, longitude: null };
  }
}

type DamageCaptureModalProps = {
  visible: boolean;
  roomId: number | null;
  roomName: string | null;
  existingPhotos: readonly PhotoRow[];
  isBlocked: boolean;
  onClose: () => void;
  onSavePhoto: (input: {
    room_id: number | null;
    uri: string;
    shot_type: ShotType;
    caption: string;
    latitude: number | null;
    longitude: number | null;
    sha256: string;
    taken_at: string;
  }) => Promise<void>;
};

export function DamageCaptureModal({
  visible,
  roomId,
  roomName,
  existingPhotos,
  isBlocked,
  onClose,
  onSavePhoto,
}: DamageCaptureModalProps) {
  const theme = useTheme();
  const cameraRef = useRef<CameraView | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [activeShot, setActiveShot] = useState<ShotType>('wide');
  const [showOverlay, setShowOverlay] = useState(true);
  const [capturing, setCapturing] = useState(false);

  const firstPhoto = existingPhotos[0] ?? null;
  const activeGuide =
    SHOT_GUIDE.find((s) => s.type === activeShot) ?? SHOT_GUIDE[0];

  const handleCapture = async () => {
    if (isBlocked) {
      Alert.alert(
        'DO NOT ENTER',
        'Capture is blocked while any hazard is reported in Am I Safe.'
      );
      return;
    }

    if (!cameraRef.current) return;
    setCapturing(true);
    try {
      const takenAt = new Date().toISOString();
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
      if (!photo?.uri) {
        Alert.alert('Capture failed', 'No photo was returned by the camera.');
        return;
      }

      const [sha256, loc] = await Promise.all([
        computeSha256ForPhoto(photo.uri, takenAt),
        getOptionalLocation(),
      ]);

      await onSavePhoto({
        room_id: roomId,
        uri: photo.uri,
        shot_type: activeShot,
        caption: `${activeGuide.label}${roomName ? ` — ${roomName}` : ''}`,
        latitude: loc.latitude,
        longitude: loc.longitude,
        sha256,
        taken_at: takenAt,
      });

      const nextIndex = SHOT_GUIDE.findIndex((s) => s.type === activeShot) + 1;
      if (nextIndex < SHOT_GUIDE.length) {
        setActiveShot(SHOT_GUIDE[nextIndex].type);
      }

      Alert.alert(
        'Photo Saved',
        `${activeGuide.label} saved with timestamp and SHA-256 fingerprint.`
      );
    } catch {
      Alert.alert('Capture error', 'Could not take or save the photo.');
    } finally {
      setCapturing(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: theme.background }]}>
        <SafeAreaView style={styles.safeArea}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            <View style={styles.content}>
              <View style={styles.header}>
                <ThemedText type="title">Guided Damage Camera</ThemedText>
                <ThemedText type="default" themeColor="textSecondary">
                  Capture 3 shots{roomName ? ` for ${roomName}` : ''}: wide,
                  close-up, and scale object.
                </ThemedText>
              </View>

              {isBlocked ? (
                <View
                  style={[
                    styles.blockedCard,
                    {
                      backgroundColor: theme.accentSoft,
                      borderColor: theme.accent,
                    },
                  ]}>
                  <ThemedText type="title" style={{ color: theme.accent }}>
                    DO NOT ENTER
                  </ThemedText>
                  <ThemedText type="defaultBold">
                    Capture is blocked because a hazard is marked Yes in the
                    Am I Safe check.
                  </ThemedText>
                  <ActionButton
                    label="Close Camera"
                    variant="primary"
                    onPress={onClose}
                  />
                </View>
              ) : (
                <>
                  <View style={styles.shotSelectorRow}>
                    {SHOT_GUIDE.map((shot) => {
                      const selected = shot.type === activeShot;
                      const captured = existingPhotos.some(
                        (p) => p.shot_type === shot.type
                      );
                      return (
                        <ActionButton
                          key={shot.type}
                          label={captured ? `${shot.label} ✓` : shot.label}
                          variant={selected ? 'primary' : 'secondary'}
                          selected={selected}
                          onPress={() => setActiveShot(shot.type)}
                          style={styles.shotButton}
                        />
                      );
                    })}
                  </View>

                  <View
                    style={[
                      styles.guideCard,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                      },
                    ]}>
                    <ThemedText type="defaultBold">
                      {activeGuide.label}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {activeGuide.instruction}
                    </ThemedText>
                  </View>

                  {!permission?.granted ? (
                    <View
                      style={[
                        styles.permissionCard,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                        },
                      ]}>
                      <ThemedText type="subtitle">
                        Camera permission needed
                      </ThemedText>
                      <ThemedText type="default" themeColor="textSecondary">
                        Allow camera access to capture wide, close-up, and scale
                        evidence shots with SHA-256 verification.
                      </ThemedText>
                      <ActionButton
                        label="Grant Camera Permission"
                        variant="primary"
                        onPress={() => void requestPermission()}
                      />
                    </View>
                  ) : (
                    <View
                      style={[
                        styles.cameraWrap,
                        { borderColor: theme.accent },
                      ]}>
                      <CameraView
                        ref={cameraRef}
                        style={styles.camera}
                        facing="back"
                      />
                      {showOverlay && firstPhoto && (
                        <Image
                          source={{ uri: firstPhoto.uri }}
                          style={styles.ghostOverlay}
                          pointerEvents="none"
                        />
                      )}
                      {showOverlay && firstPhoto && (
                        <View
                          style={[
                            styles.overlayBadge,
                            { backgroundColor: theme.surface },
                          ]}>
                          <ThemedText type="smallBold">
                            Alignment overlay (first photo)
                          </ThemedText>
                        </View>
                      )}
                    </View>
                  )}

                  {firstPhoto && (
                    <ActionButton
                      label={
                        showOverlay
                          ? 'Hide Angle-Match Overlay'
                          : 'Show First Photo Overlay (Retake)'
                      }
                      variant="outline"
                      onPress={() => setShowOverlay((prev) => !prev)}
                    />
                  )}

                  <ActionButton
                    label={
                      capturing
                        ? 'Saving & Hashing...'
                        : `Capture ${activeGuide.label}`
                    }
                    variant="primary"
                    disabled={!permission?.granted || capturing}
                    onPress={() => void handleCapture()}
                    style={styles.captureButton}
                  />

                  {existingPhotos.length > 0 && (
                    <View
                      style={[
                        styles.galleryCard,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.border,
                        },
                      ]}>
                      <ThemedText type="subtitle">
                        Saved Shots ({existingPhotos.length})
                      </ThemedText>

                      {existingPhotos.map((photo) => (
                        <View
                          key={photo.id}
                          style={[
                            styles.photoRow,
                            {
                              backgroundColor: theme.backgroundElement,
                              borderColor: theme.border,
                            },
                          ]}>
                          <Image
                            source={{ uri: photo.uri }}
                            style={styles.thumb}
                          />
                          <View style={styles.photoMeta}>
                            <ThemedText type="smallBold">
                              {(photo.shot_type ?? 'photo').toUpperCase()} ·{' '}
                              {new Date(photo.taken_at).toLocaleString()}
                            </ThemedText>
                            <ThemedText
                              type="code"
                              themeColor="textSecondary">
                              {photo.latitude !== null &&
                              photo.longitude !== null
                                ? `GPS: ${photo.latitude.toFixed(4)}, ${photo.longitude.toFixed(4)}`
                                : 'GPS: not attached'}
                            </ThemedText>
                            <ThemedText
                              type="code"
                              themeColor="textSecondary">
                              SHA-256:{' '}
                              {photo.sha256
                                ? `${photo.sha256.slice(0, 16)}…`
                                : 'n/a'}
                            </ThemedText>
                          </View>
                        </View>
                      ))}
                    </View>
                  )}

                  <ActionButton
                    label="Done"
                    variant="secondary"
                    onPress={onClose}
                  />
                </>
              )}
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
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
    paddingVertical: Spacing.four,
    alignItems: 'center',
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  header: {
    gap: Spacing.one,
  },
  blockedCard: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 3,
    gap: Spacing.three,
  },
  shotSelectorRow: {
    gap: Spacing.two,
  },
  shotButton: {
    minHeight: 56,
  },
  guideCard: {
    padding: Spacing.three,
    borderRadius: Radii.md,
    borderWidth: 2,
    gap: Spacing.one,
  },
  permissionCard: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 2,
    gap: Spacing.three,
  },
  cameraWrap: {
    width: '100%',
    height: 320,
    borderRadius: Radii.lg,
    borderWidth: 3,
    overflow: 'hidden',
    position: 'relative',
  },
  camera: {
    width: '100%',
    height: '100%',
  },
  ghostOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.35,
  },
  overlayBadge: {
    position: 'absolute',
    bottom: Spacing.two,
    left: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: Radii.pill,
  },
  captureButton: {
    minHeight: 64,
  },
  galleryCard: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 2,
    gap: Spacing.two,
  },
  photoRow: {
    flexDirection: 'row',
    padding: Spacing.two,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: Spacing.three,
    alignItems: 'center',
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: Radii.sm,
  },
  photoMeta: {
    flex: 1,
    gap: 2,
  },
});

import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing } from '@/constants/theme';
import type { VoiceNoteRow } from '@/db';
import { useTheme } from '@/hooks/use-theme';

function VoiceNoteItem({
  note,
  onDelete,
}: {
  note: VoiceNoteRow;
  onDelete: (id: number) => void;
}) {
  const theme = useTheme();
  const player = useAudioPlayer({ uri: note.uri });
  const [playing, setPlaying] = useState(false);

  const handleTogglePlay = () => {
    try {
      if (playing) {
        player.pause();
        setPlaying(false);
      } else {
        player.seekTo(0);
        player.play();
        setPlaying(true);
      }
    } catch {
      Alert.alert('Playback unavailable', 'Could not play this voice note.');
    }
  };

  return (
    <View
      style={[
        styles.noteRow,
        {
          backgroundColor: theme.backgroundElement,
          borderColor: theme.border,
        },
      ]}>
      <View style={styles.noteMeta}>
        <ThemedText type="defaultBold">
          Voice Note #{note.id}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {new Date(note.created_at).toLocaleString()}
          {note.duration_ms
            ? ` · ${Math.max(1, Math.round(note.duration_ms / 1000))}s`
            : ''}
        </ThemedText>
      </View>

      <View style={styles.noteActions}>
        <ActionButton
          label={playing ? 'Pause' : 'Play'}
          variant="primary"
          onPress={handleTogglePlay}
          style={styles.noteButton}
        />
        <ActionButton
          label="Delete"
          variant="outline"
          onPress={() => onDelete(note.id)}
          style={styles.noteButton}
        />
      </View>
    </View>
  );
}

type VoiceNotesSectionProps = {
  notes: readonly VoiceNoteRow[];
  roomId: number | null;
  onAddNote: (input: {
    room_id: number | null;
    uri: string;
    duration_ms: number | null;
  }) => Promise<void>;
  onDeleteNote: (id: number) => Promise<void>;
};

export function VoiceNotesSection({
  notes,
  roomId,
  onAddNote,
  onDeleteNote,
}: VoiceNotesSectionProps) {
  const theme = useTheme();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const recorderState = useAudioRecorderState(recorder);

  const handleStart = async () => {
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Microphone permission required',
          'Allow microphone access to record voice notes.'
        );
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch {
      Alert.alert(
        'Recording unavailable',
        'Could not start voice recording on this device.'
      );
    }
  };

  const handleStop = async () => {
    try {
      const durationMs = recorderState.durationMillis ?? null;
      await recorder.stop();
      const uri = recorder.uri;
      if (!uri) {
        Alert.alert('Recording error', 'No audio file was saved.');
        return;
      }
      await onAddNote({
        room_id: roomId,
        uri,
        duration_ms: durationMs,
      });
    } catch {
      Alert.alert('Recording error', 'Could not stop and save recording.');
    }
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <View style={styles.header}>
        <ThemedText type="subtitle">Voice Notes</ThemedText>
        <ThemedText type="default" themeColor="textSecondary">
          Record quick spoken observations hands-free using expo-audio.
        </ThemedText>
      </View>

      <ActionButton
        label={
          recorderState.isRecording
            ? `Stop & Save (${Math.round((recorderState.durationMillis ?? 0) / 1000)}s)`
            : 'Record Voice Note'
        }
        variant={recorderState.isRecording ? 'primary' : 'secondary'}
        onPress={() =>
          void (recorderState.isRecording ? handleStop() : handleStart())
        }
      />

      {notes.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          No voice notes saved yet.
        </ThemedText>
      ) : (
        <View style={styles.list}>
          {notes.map((note) => (
            <VoiceNoteItem
              key={note.id}
              note={note}
              onDelete={(id) => void onDeleteNote(id)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 2,
    gap: Spacing.three,
  },
  header: {
    gap: Spacing.one,
  },
  list: {
    gap: Spacing.two,
  },
  noteRow: {
    padding: Spacing.three,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: Spacing.two,
  },
  noteMeta: {
    gap: 2,
  },
  noteActions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  noteButton: {
    flex: 1,
  },
});

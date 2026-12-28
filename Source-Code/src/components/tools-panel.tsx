import { Alert, StyleSheet, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/i18n';
import { useTheme } from '@/hooks/use-theme';
import {
  exportBackupZip,
  generateAndShareClaimPdf,
  pickAndParseBackupZip,
  type AppBackupPayload,
} from '@/utils/claim-export';

type ToolsPanelProps = {
  payload: AppBackupPayload;
  demoMode: boolean;
  onToggleDemoMode: (next: boolean) => void;
  onRestoreBackup: (data: AppBackupPayload) => Promise<void>;
};

export function ToolsPanel({
  payload,
  demoMode,
  onToggleDemoMode,
  onRestoreBackup,
}: ToolsPanelProps) {
  const theme = useTheme();
  const { language, setLanguage, largeFont, setLargeFont, t } = useI18n();

  const handleExportPdf = async () => {
    try {
      const uri = await generateAndShareClaimPdf(payload);
      Alert.alert('PDF Report Ready', `Generated claim PDF: ${uri}`);
    } catch {
      Alert.alert('PDF Error', 'Could not generate claim PDF on this device.');
    }
  };

  const handleBackupZip = async () => {
    try {
      const uri = await exportBackupZip(payload);
      Alert.alert('Backup Created', `Saved zip backup: ${uri}`);
    } catch {
      Alert.alert('Backup Error', 'Could not create backup zip archive.');
    }
  };

  const handleRestoreZip = async () => {
    try {
      const parsed = await pickAndParseBackupZip();
      if (!parsed) return;
      Alert.alert(
        'Overwrite Existing Data?',
        `Restoring will replace your current workspace with ${parsed.rooms.length} room(s) and ${parsed.damages.length} damage(s) from ${new Date(parsed.exportedAt).toLocaleString()}.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Overwrite & Restore',
            style: 'destructive',
            onPress: () => {
              void onRestoreBackup(parsed);
            },
          },
        ]
      );
    } catch (err) {
      Alert.alert(
        'Restore Failed',
        err instanceof Error ? err.message : 'Invalid zip backup file.'
      );
    }
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <ThemedText type="subtitle">Language, Export & Demo Mode</ThemedText>

      <View style={styles.section}>
        <ThemedText type="smallBold">{t.languageLabel}</ThemedText>
        <View style={styles.row}>
          <ActionButton
            label="English"
            variant={language === 'en' ? 'primary' : 'secondary'}
            selected={language === 'en'}
            onPress={() => setLanguage('en')}
            style={styles.flexBtn}
          />
          <ActionButton
            label="தமிழ் (Tamil)"
            variant={language === 'ta' ? 'primary' : 'secondary'}
            selected={language === 'ta'}
            onPress={() => setLanguage('ta')}
            style={styles.flexBtn}
          />
        </View>
        <ActionButton
          label={largeFont ? 'Extra-Large Font: ON' : 'Extra-Large Font: OFF'}
          variant={largeFont ? 'primary' : 'outline'}
          onPress={() => setLargeFont(!largeFont)}
        />
      </View>

      <View style={styles.section}>
        <ThemedText type="smallBold">Reports & Backups</ThemedText>
        <ActionButton
          label="Generate Claim-Ready PDF & Share"
          variant="primary"
          onPress={() => void handleExportPdf()}
        />
        <View style={styles.row}>
          <ActionButton
            label="Backup (.zip)"
            variant="secondary"
            onPress={() => void handleBackupZip()}
            style={styles.flexBtn}
          />
          <ActionButton
            label="Restore (.zip)"
            variant="outline"
            onPress={() => void handleRestoreZip()}
            style={styles.flexBtn}
          />
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="smallBold">Demo Mode</ThemedText>
        <ActionButton
          label={
            demoMode
              ? 'Exit Flooded House Demo Mode'
              : 'Load Flooded House Demo Mode'
          }
          variant={demoMode ? 'primary' : 'outline'}
          onPress={() => onToggleDemoMode(!demoMode)}
        />
      </View>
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
  section: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  flexBtn: {
    flex: 1,
  },
});

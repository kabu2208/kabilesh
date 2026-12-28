import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radii, Spacing } from '@/constants/theme';
import { HAZARD_QUESTIONS, useSafetyState } from '@/hooks/safety-state';
import { useTheme } from '@/hooks/use-theme';

type SafetyCheckModalProps = {
  visible: boolean;
  onClose: () => void;
  onCallHelp: () => void;
};

export function SafetyCheckModal({
  visible,
  onClose,
  onCallHelp,
}: SafetyCheckModalProps) {
  const theme = useTheme();
  const { answers, hasHazard, isSafeToEnter, hazardCount, setAnswer, reset } =
    useSafetyState();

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
                <ThemedText type="title">Am I Safe?</ThemedText>
                <ThemedText type="default" themeColor="textSecondary">
                  Answer all 4 checks before entering or capturing damage. Any
                  &ldquo;Yes&rdquo; blocks capture immediately.
                </ThemedText>
              </View>

              {hasHazard && (
                <View
                  style={[
                    styles.warningBanner,
                    {
                      backgroundColor: theme.accentSoft,
                      borderColor: theme.accent,
                    },
                  ]}>
                  <ThemedText type="title" style={{ color: theme.accent }}>
                    DO NOT ENTER
                  </ThemedText>
                  <ThemedText type="defaultBold">
                    {hazardCount} active hazard{hazardCount > 1 ? 's' : ''}{' '}
                    reported. Capture Damage is blocked until safe.
                  </ThemedText>
                  <ActionButton
                    label="Call Help Now"
                    variant="primary"
                    onPress={onCallHelp}
                    style={styles.callHelpButton}
                  />
                </View>
              )}

              {isSafeToEnter && (
                <View
                  style={[
                    styles.safeBanner,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}>
                  <ThemedText type="subtitle">
                    No reported hazards — proceed with caution
                  </ThemedText>
                  <ThemedText type="default" themeColor="textSecondary">
                    All 4 safety checks are &ldquo;No&rdquo;. Capture Damage is
                    available.
                  </ThemedText>
                </View>
              )}

              <View style={styles.questionsList}>
                {HAZARD_QUESTIONS.map((item) => {
                  const current = answers[item.key];
                  return (
                    <View
                      key={item.key}
                      style={[
                        styles.questionCard,
                        {
                          backgroundColor: theme.surface,
                          borderColor:
                            current === 'yes' ? theme.accent : theme.border,
                        },
                      ]}>
                      <ThemedText type="subtitle">{item.label}</ThemedText>
                      <ThemedText type="default" themeColor="textSecondary">
                        {item.detail}
                      </ThemedText>

                      <View style={styles.answerRow}>
                        <ActionButton
                          label="Yes"
                          variant={current === 'yes' ? 'primary' : 'outline'}
                          selected={current === 'yes'}
                          onPress={() => setAnswer(item.key, 'yes')}
                          style={styles.answerButton}
                        />
                        <ActionButton
                          label="No"
                          variant="secondary"
                          selected={current === 'no'}
                          onPress={() => setAnswer(item.key, 'no')}
                          style={styles.answerButton}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>

              <View style={styles.footerActions}>
                <ActionButton
                  label="Reset Safety Check"
                  variant="outline"
                  onPress={reset}
                />
                <ActionButton
                  label="Back to Crisis Home"
                  variant="secondary"
                  onPress={onClose}
                />
              </View>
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
    gap: Spacing.four,
  },
  header: {
    gap: Spacing.two,
  },
  warningBanner: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 3,
    gap: Spacing.three,
  },
  callHelpButton: {
    minHeight: 64,
  },
  safeBanner: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 2,
    gap: Spacing.two,
  },
  questionsList: {
    gap: Spacing.three,
  },
  questionCard: {
    padding: Spacing.four,
    borderRadius: Radii.lg,
    borderWidth: 2,
    gap: Spacing.two,
  },
  answerRow: {
    flexDirection: 'row',
    gap: Spacing.three,
    marginTop: Spacing.one,
  },
  answerButton: {
    flex: 1,
    minHeight: 60,
  },
  footerActions: {
    gap: Spacing.three,
    paddingBottom: Spacing.four,
  },
});

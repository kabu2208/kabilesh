import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing, TouchTarget } from '@/constants/theme';
import { DISASTER_GUIDES, type DisasterId } from '@/data/ndma-guides';
import { useI18n } from '@/hooks/i18n';
import { useTheme } from '@/hooks/use-theme';

function GuideSection({
  title,
  items,
  accentBorder,
}: {
  title: string;
  items: readonly string[];
  accentBorder?: boolean;
}) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.sectionBox,
        {
          backgroundColor: accentBorder
            ? theme.accentSoft
            : theme.backgroundElement,
          borderColor: accentBorder ? theme.accent : theme.border,
        },
      ]}>
      <ThemedText
        type="defaultBold"
        style={accentBorder ? { color: theme.accent } : undefined}>
        {title}
      </ThemedText>

      <View style={styles.bulletList}>
        {items.map((item, idx) => (
          <View key={idx} style={styles.bulletRow}>
            <ThemedText
              type="defaultBold"
              style={[
                styles.bulletDot,
                { color: accentBorder ? theme.accent : theme.text },
              ]}>
              •
            </ThemedText>
            <ThemedText type="default" style={styles.bulletText}>
              {item}
            </ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

export function DisasterGuidesSection() {
  const theme = useTheme();
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<DisasterId>('flood');
  const [query, setQuery] = useState('');

  const activeGuide =
    DISASTER_GUIDES.find((guide) => guide.id === selectedId) ??
    DISASTER_GUIDES[0];

  const normalizedQuery = query.trim().toLowerCase();
  const filterItems = (items: readonly string[]) =>
    normalizedQuery
      ? items.filter((item) => item.toLowerCase().includes(normalizedQuery))
      : items;

  const doNowItems = filterItems(activeGuide.doNow);
  const neverDoItems = filterItems(activeGuide.neverDo);
  const afterItems = filterItems(activeGuide.after);
  const hasMatches =
    doNowItems.length > 0 || neverDoItems.length > 0 || afterItems.length > 0;

  const getLocalizedTitle = (id: DisasterId) => t[id];

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: theme.accentSoft }]}>
          <ThemedText type="smallBold" style={{ color: theme.accent }}>
            {t.offlineReady}
          </ThemedText>
        </View>
        <ThemedText type="subtitle">{t.emergencyGuides}</ThemedText>
        <ThemedText type="default" themeColor="textSecondary">
          Quick {t.doNow}, {t.neverDo}, and {t.after} steps stored offline on
          this device.
        </ThemedText>
      </View>

      <View style={styles.selectorGrid}>
        {DISASTER_GUIDES.map((guide) => {
          const isSelected = guide.id === activeGuide.id;
          return (
            <ActionButton
              key={guide.id}
              label={getLocalizedTitle(guide.id)}
              variant={isSelected ? 'primary' : 'secondary'}
              selected={isSelected}
              onPress={() => setSelectedId(guide.id)}
              style={styles.selectorButton}
            />
          );
        })}
      </View>

      <View style={styles.searchRow}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t.searchGuidesPlaceholder}
          placeholderTextColor={theme.textSecondary}
          style={[
            styles.searchInput,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
              color: theme.text,
            },
          ]}
        />
        {query.length > 0 && (
          <ActionButton
            label={t.clearSearch}
            variant="outline"
            onPress={() => setQuery('')}
            style={styles.clearBtn}
          />
        )}
      </View>

      <View style={styles.guideBody}>
        <ThemedText type="subtitle">
          {getLocalizedTitle(activeGuide.id)}
        </ThemedText>
        <ThemedText type="default" themeColor="textSecondary">
          {activeGuide.tagline}
        </ThemedText>

        {!hasMatches ? (
          <ThemedText type="default" themeColor="textSecondary">
            {t.noGuideMatches}
          </ThemedText>
        ) : (
          <>
            {doNowItems.length > 0 && (
              <GuideSection title={t.doNow} items={doNowItems} />
            )}
            {neverDoItems.length > 0 && (
              <GuideSection
                title={t.neverDo}
                items={neverDoItems}
                accentBorder
              />
            )}
            {afterItems.length > 0 && (
              <GuideSection title={t.after} items={afterItems} />
            )}
          </>
        )}

        <View
          style={[
            styles.sourceBox,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
            },
          ]}>
          <ThemedText type="smallBold">{t.source}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {activeGuide.sourceName}
          </ThemedText>
          <ThemedText type="code" themeColor="textSecondary">
            {activeGuide.sourceUrl}
          </ThemedText>
          <ThemedText type="smallBold" style={{ color: theme.accent }}>
            India Helplines: 112 (Emergency) · 101 (Fire) · 108 (Ambulance) ·
            1078 (NDMA)
          </ThemedText>
        </View>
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
  header: {
    gap: Spacing.two,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one + 2,
    borderRadius: Radii.pill,
  },
  selectorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  selectorButton: {
    flexGrow: 1,
    minWidth: '45%',
  },
  searchRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    minHeight: TouchTarget.minHeight,
    borderRadius: Radii.md,
    borderWidth: 2,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  clearBtn: {
    minWidth: 88,
    paddingHorizontal: Spacing.three,
  },
  guideBody: {
    gap: Spacing.three,
    marginTop: Spacing.one,
  },
  sectionBox: {
    padding: Spacing.three,
    borderRadius: Radii.md,
    borderWidth: 2,
    gap: Spacing.two,
  },
  bulletList: {
    gap: Spacing.two,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  bulletDot: {
    width: 14,
  },
  bulletText: {
    flex: 1,
  },
  sourceBox: {
    padding: Spacing.three,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: Spacing.one,
  },
});

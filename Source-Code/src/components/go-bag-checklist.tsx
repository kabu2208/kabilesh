import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing, TouchTarget } from '@/constants/theme';
import { checklistRepo, type ChecklistItemRow } from '@/db';
import {
  cancelExpiryReminder,
  parseExpiryDate,
  scheduleExpiryReminder,
} from '@/hooks/go-bag-reminders';
import { useI18n } from '@/hooks/i18n';
import { useTheme } from '@/hooks/use-theme';

const DEFAULT_GO_BAG_ITEMS: readonly {
  title: string;
  category: string;
  expiryOffsetDays: number | null;
}[] = [
  { title: 'Drinking water (4L/person)', category: 'Water', expiryOffsetDays: 180 },
  { title: 'Dry food / energy bars', category: 'Food', expiryOffsetDays: 120 },
  { title: 'First-aid kit', category: 'Medical', expiryOffsetDays: 365 },
  { title: 'Prescription medicines', category: 'Medical', expiryOffsetDays: 30 },
  { title: 'Torch + spare batteries', category: 'Light', expiryOffsetDays: 365 },
  { title: 'Power bank + charging cable', category: 'Power', expiryOffsetDays: null },
  { title: 'ID & insurance copies', category: 'Docs', expiryOffsetDays: null },
  { title: 'Cash & emergency contact card', category: 'Docs', expiryOffsetDays: null },
];

function formatFutureDate(daysAhead: number): string {
  const d = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getExpiryStatus(
  expiryDate: string | null
): 'none' | 'ok' | 'soon' | 'expired' {
  if (!expiryDate) return 'none';
  const parsed = parseExpiryDate(expiryDate);
  if (!parsed) return 'none';
  const diffDays = (parsed.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
  if (diffDays < 0) return 'expired';
  if (diffDays <= 14) return 'soon';
  return 'ok';
}

function makeMemorySeed(): ChecklistItemRow[] {
  const now = new Date().toISOString();
  return DEFAULT_GO_BAG_ITEMS.map((item, idx) => ({
    id: idx + 1,
    room_id: null,
    title: item.title,
    category: item.category,
    is_done: 0,
    sort_order: idx,
    expiry_date:
      item.expiryOffsetDays !== null
        ? formatFutureDate(item.expiryOffsetDays)
        : null,
    reminder_id: null,
    created_at: now,
    updated_at: now,
  }));
}

export function GoBagChecklist() {
  const theme = useTheme();
  const { t } = useI18n();
  const [items, setItems] = useState<ChecklistItemRow[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newExpiry, setNewExpiry] = useState('');
  const [usingMemoryFallback, setUsingMemoryFallback] = useState(
    Platform.OS === 'web'
  );

  const loadItems = useCallback(async () => {
    if (Platform.OS === 'web') {
      setItems((prev) => (prev.length > 0 ? prev : makeMemorySeed()));
      setUsingMemoryFallback(true);
      return;
    }
    try {
      let rows = await checklistRepo.list();
      if (rows.length === 0) {
        for (let i = 0; i < DEFAULT_GO_BAG_ITEMS.length; i += 1) {
          const item = DEFAULT_GO_BAG_ITEMS[i];
          await checklistRepo.create({
            title: item.title,
            category: item.category,
            sort_order: i,
            expiry_date:
              item.expiryOffsetDays !== null
                ? formatFutureDate(item.expiryOffsetDays)
                : null,
          });
        }
        rows = await checklistRepo.list();
      }
      setItems(rows);
      setUsingMemoryFallback(false);
    } catch {
      setItems((prev) => (prev.length > 0 ? prev : makeMemorySeed()));
      setUsingMemoryFallback(true);
    }
  }, []);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const handleToggleDone = async (item: ChecklistItemRow) => {
    const nextDone = item.is_done === 0;
    if (!usingMemoryFallback) {
      await checklistRepo.setDone(item.id, nextDone);
      await loadItems();
      return;
    }
    setItems((prev) =>
      prev.map((row) =>
        row.id === item.id ? { ...row, is_done: nextDone ? 1 : 0 } : row
      )
    );
  };

  const handleAddItem = async () => {
    const title = newTitle.trim();
    const expiry = newExpiry.trim();
    if (!title) {
      Alert.alert('Item name required', 'Enter a go-bag item to add.');
      return;
    }
    if (expiry && !parseExpiryDate(expiry)) {
      Alert.alert('Invalid date', 'Use format YYYY-MM-DD (e.g. 2027-06-30).');
      return;
    }

    if (!usingMemoryFallback) {
      await checklistRepo.create({
        title,
        category: 'Custom',
        sort_order: items.length,
        expiry_date: expiry || null,
      });
      await loadItems();
    } else {
      const now = new Date().toISOString();
      setItems((prev) => [
        ...prev,
        {
          id: Date.now(),
          room_id: null,
          title,
          category: 'Custom',
          is_done: 0,
          sort_order: prev.length,
          expiry_date: expiry || null,
          reminder_id: null,
          created_at: now,
          updated_at: now,
        },
      ]);
    }
    setNewTitle('');
    setNewExpiry('');
  };

  const handleToggleReminder = async (item: ChecklistItemRow) => {
    if (!item.expiry_date) {
      Alert.alert('No expiry date', 'Add an item with an expiry date first.');
      return;
    }

    if (item.reminder_id) {
      await cancelExpiryReminder(item.reminder_id);
      if (!usingMemoryFallback) {
        await checklistRepo.setExpiryAndReminder(item.id, item.expiry_date, null);
        await loadItems();
      } else {
        setItems((prev) =>
          prev.map((row) =>
            row.id === item.id ? { ...row, reminder_id: null } : row
          )
        );
      }
      return;
    }

    const result = await scheduleExpiryReminder(item.title, item.expiry_date);
    if (!result.id) {
      Alert.alert(
        'Reminder not scheduled',
        result.reason ?? 'Could not schedule local reminder.'
      );
      return;
    }

    if (!usingMemoryFallback) {
      await checklistRepo.setExpiryAndReminder(
        item.id,
        item.expiry_date,
        result.id
      );
      await loadItems();
    } else {
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, reminder_id: result.id } : row
        )
      );
    }

    Alert.alert(
      'Reminder Set',
      `Local reminder scheduled for "${item.title}" (before ${item.expiry_date}).`
    );
  };

  const handleDelete = async (item: ChecklistItemRow) => {
    if (item.reminder_id) {
      await cancelExpiryReminder(item.reminder_id);
    }
    if (!usingMemoryFallback) {
      await checklistRepo.remove(item.id);
      await loadItems();
      return;
    }
    setItems((prev) => prev.filter((row) => row.id !== item.id));
  };

  const packedCount = items.filter((item) => item.is_done === 1).length;
  const expiringCount = items.filter((item) => {
    const status = getExpiryStatus(item.expiry_date);
    return status === 'soon' || status === 'expired';
  }).length;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <View style={styles.header}>
        <ThemedText type="subtitle">{t.goBagTitle}</ThemedText>
        <ThemedText type="default" themeColor="textSecondary">
          {packedCount} / {items.length} packed
          {expiringCount > 0 ? ` · ${expiringCount} expiring soon` : ''}
        </ThemedText>
        {usingMemoryFallback && (
          <ThemedText type="small" themeColor="textSecondary">
            Preview mode on web. Saved in SQLite with local reminders on
            Android/iOS.
          </ThemedText>
        )}
      </View>

      <View style={styles.form}>
        <TextInput
          value={newTitle}
          onChangeText={setNewTitle}
          placeholder="Add item (e.g. Water filter)"
          placeholderTextColor={theme.textSecondary}
          style={[
            styles.input,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
              color: theme.text,
            },
          ]}
        />
        <TextInput
          value={newExpiry}
          onChangeText={setNewExpiry}
          placeholder="Expiry date YYYY-MM-DD (optional)"
          placeholderTextColor={theme.textSecondary}
          autoCapitalize="none"
          style={[
            styles.input,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
              color: theme.text,
            },
          ]}
        />
        <ActionButton
          label="Add to Go-Bag"
          variant="primary"
          onPress={handleAddItem}
        />
      </View>

      <View style={styles.list}>
        {items.map((item) => {
          const done = item.is_done === 1;
          const status = getExpiryStatus(item.expiry_date);
          const isUrgent = status === 'expired' || status === 'soon';

          return (
            <View
              key={item.id}
              style={[
                styles.itemCard,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: isUrgent ? theme.accent : theme.border,
                },
              ]}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done }}
                onPress={() => void handleToggleDone(item)}
                style={styles.itemToggle}>
                <View
                  style={[
                    styles.checkbox,
                    {
                      backgroundColor: done ? theme.accent : theme.surface,
                      borderColor: done ? theme.accent : theme.border,
                    },
                  ]}>
                  {done && (
                    <ThemedText
                      type="defaultBold"
                      style={{ color: theme.accentText }}>
                      ✓
                    </ThemedText>
                  )}
                </View>

                <View style={styles.itemInfo}>
                  <ThemedText
                    type="defaultBold"
                    style={done ? styles.doneText : undefined}>
                    {item.title}
                  </ThemedText>

                  <ThemedText
                    type="small"
                    style={isUrgent ? { color: theme.accent } : undefined}
                    themeColor={isUrgent ? undefined : 'textSecondary'}>
                    {item.expiry_date
                      ? status === 'expired'
                        ? `EXPIRED · ${item.expiry_date}`
                        : status === 'soon'
                          ? `EXPIRING SOON · ${item.expiry_date}`
                          : `Expires ${item.expiry_date}`
                      : 'No expiry date'}
                  </ThemedText>
                </View>
              </Pressable>

              <View style={styles.itemActions}>
                {item.expiry_date && (
                  <ActionButton
                    label={item.reminder_id ? 'Reminder On' : 'Set Reminder'}
                    variant={item.reminder_id ? 'primary' : 'outline'}
                    onPress={() => void handleToggleReminder(item)}
                    style={styles.itemActionButton}
                  />
                )}
                <ActionButton
                  label="Remove"
                  variant="secondary"
                  onPress={() => void handleDelete(item)}
                  style={styles.itemActionButton}
                />
              </View>
            </View>
          );
        })}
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
    gap: Spacing.one,
  },
  form: {
    gap: Spacing.two,
  },
  input: {
    minHeight: TouchTarget.minHeight,
    borderRadius: Radii.md,
    borderWidth: 2,
    paddingHorizontal: Spacing.three,
    fontSize: 18,
  },
  list: {
    gap: Spacing.three,
  },
  itemCard: {
    padding: Spacing.three,
    borderRadius: Radii.md,
    borderWidth: 2,
    gap: Spacing.two,
  },
  itemToggle: {
    minHeight: TouchTarget.minHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  checkbox: {
    width: 32,
    height: 32,
    borderRadius: Radii.sm,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    flex: 1,
    gap: 2,
  },
  doneText: {
    textDecorationLine: 'line-through',
    opacity: 0.7,
  },
  itemActions: {
    flexDirection: 'row',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  itemActionButton: {
    flex: 1,
    minWidth: 130,
  },
});

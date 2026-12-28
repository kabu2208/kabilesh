import { useMemo, useState } from 'react';
import {
  Image,
  PanResponder,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import { ActionButton } from '@/components/action-button';
import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing } from '@/constants/theme';
import type { PhotoRow } from '@/db';
import { useTheme } from '@/hooks/use-theme';

type BeforeAfterSliderProps = {
  photos: readonly PhotoRow[];
};

export function BeforeAfterSlider({ photos }: BeforeAfterSliderProps) {
  const theme = useTheme();
  const [containerWidth, setContainerWidth] = useState(300);
  const [ratio, setRatio] = useState(0.5);

  const beforePhoto = photos[photos.length - 1] ?? null;
  const afterPhoto = photos.length >= 2 ? photos[0] : null;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const x = evt.nativeEvent.locationX;
          setRatio(Math.min(1, Math.max(0, x / Math.max(1, containerWidth))));
        },
        onPanResponderMove: (evt) => {
          const x = evt.nativeEvent.locationX;
          setRatio(Math.min(1, Math.max(0, x / Math.max(1, containerWidth))));
        },
      }),
    [containerWidth]
  );

  const handleLayout = (evt: LayoutChangeEvent) => {
    setContainerWidth(evt.nativeEvent.layout.width);
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <View style={styles.header}>
        <ThemedText type="subtitle">Before / After Slider</ThemedText>
        <ThemedText type="default" themeColor="textSecondary">
          Drag horizontally to compare the first and latest photo.
        </ThemedText>
      </View>

      {!beforePhoto || !afterPhoto ? (
        <View
          style={[
            styles.emptyBox,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: theme.border,
            },
          ]}>
          <ThemedText type="small" themeColor="textSecondary">
            Capture at least 2 photos to enable the draggable before/after
            comparison slider.
          </ThemedText>
        </View>
      ) : (
        <>
          <View
            onLayout={handleLayout}
            style={[styles.sliderFrame, { borderColor: theme.accent }]}
            {...panResponder.panHandlers}>
            <Image
              source={{ uri: afterPhoto.uri }}
              style={styles.fullImage}
              resizeMode="cover"
            />
            <View
              style={[
                styles.beforeClip,
                { width: Math.round(containerWidth * ratio) },
              ]}>
              <Image
                source={{ uri: beforePhoto.uri }}
                style={{ width: containerWidth, height: 240 }}
                resizeMode="cover"
              />
            </View>
            <View
              style={[
                styles.handleLine,
                {
                  left: Math.round(containerWidth * ratio) - 2,
                  backgroundColor: theme.accent,
                },
              ]}>
              <View
                style={[
                  styles.handleKnob,
                  { backgroundColor: theme.accent, borderColor: theme.surface },
                ]}>
                <ThemedText
                  type="smallBold"
                  style={{ color: theme.accentText }}>
                  ⇄
                </ThemedText>
              </View>
            </View>
          </View>

          <View style={styles.labelRow}>
            <ThemedText type="smallBold">
              Before: {Math.round(ratio * 100)}%
            </ThemedText>
            <ThemedText type="smallBold">
              After: {Math.round((1 - ratio) * 100)}%
            </ThemedText>
          </View>

          <View style={styles.presetRow}>
            <ActionButton
              label="Before"
              variant="secondary"
              onPress={() => setRatio(1)}
              style={styles.presetBtn}
            />
            <ActionButton
              label="50 / 50"
              variant="outline"
              onPress={() => setRatio(0.5)}
              style={styles.presetBtn}
            />
            <ActionButton
              label="After"
              variant="secondary"
              onPress={() => setRatio(0)}
              style={styles.presetBtn}
            />
          </View>
        </>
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
  emptyBox: {
    padding: Spacing.three,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  sliderFrame: {
    width: '100%',
    height: 240,
    borderRadius: Radii.md,
    borderWidth: 2,
    overflow: 'hidden',
    position: 'relative',
  },
  fullImage: {
    width: '100%',
    height: 240,
  },
  beforeClip: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  handleLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handleKnob: {
    width: 40,
    height: 40,
    borderRadius: Radii.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  presetRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  presetBtn: {
    flex: 1,
  },
});

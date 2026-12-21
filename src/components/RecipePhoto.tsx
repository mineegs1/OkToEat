import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import {
    fetchRecipePhoto,
    getCachedRecipePhoto,
} from '@/services/recipePhotos';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';

interface RecipePhotoProps {
  recipeId: string;
  imageUrl?: string | null;
  fallbackSearchTerm?: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  accentColor: string;
  height?: number;
  categoryLabel?: string;
  prepMinutes?: number;
}

export function RecipePhoto({
  recipeId,
  imageUrl,
  fallbackSearchTerm,
  icon,
  accentColor,
  height = 152,
  categoryLabel,
  prepMinutes,
}: RecipePhotoProps) {
  const { colors, fonts } = useTheme();
  const cachedUrl = imageUrl || getCachedRecipePhoto(recipeId);

  const [fetched, setFetched] = useState<{
    recipeId: string;
    url: string | null;
  }>({ recipeId, url: null });
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  useEffect(() => {
    if (cachedUrl) return;
    let active = true;

    fetchRecipePhoto(recipeId, fallbackSearchTerm)
      .then((url) => {
        if (active && url) {
          setFetched({ recipeId, url });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [cachedUrl, recipeId, fallbackSearchTerm]);

  const photoUrl =
    cachedUrl ?? (fetched.recipeId === recipeId ? fetched.url : null);
  const canShowImage = Boolean(photoUrl && failedUrl !== photoUrl);

  return (
    <View
      style={[
        styles.container,
        {
          height,
          backgroundColor: `${accentColor}1C`,
          borderColor: colors.border,
        },
      ]}
    >
      {canShowImage && photoUrl ? (
        <Image
          source={{ uri: photoUrl }}
          style={styles.image}
          resizeMode="cover"
          onError={() => setFailedUrl(photoUrl)}
        />
      ) : (
        <View style={styles.fallbackCenter}>
          <View
            style={[
              styles.fallbackCircle,
              { backgroundColor: `${accentColor}26` },
            ]}
          >
            <Ionicons name={icon} size={34} color={accentColor} />
          </View>
        </View>
      )}

      {categoryLabel || prepMinutes !== undefined ? (
        <View style={styles.overlayRow}>
          {categoryLabel ? (
            <View style={styles.overlayBadge}>
              <Text
                style={[styles.overlayBadgeText, { fontFamily: fonts.bold }]}
              >
                {categoryLabel}
              </Text>
            </View>
          ) : (
            <View />
          )}

          {prepMinutes !== undefined ? (
            <View style={styles.overlayBadge}>
              <Ionicons name="time-outline" size={13} color="#FFFFFF" />
              <Text
                style={[styles.overlayBadgeText, { fontFamily: fonts.bold }]}
              >
                {prepMinutes} min
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  fallbackCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackCircle: {
    width: 68,
    height: 68,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayRow: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  overlayBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: radius.full,
    backgroundColor: 'rgba(13, 17, 26, 0.72)',
  },
  overlayBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
  },
});

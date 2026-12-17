import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { radius } from '@/theme/tokens';

interface ProfileAvatarProps {
  name: string;
  avatarColor: string;
  avatarUri?: string | null;
  size?: number;
  borderColor?: string;
}

export function ProfileAvatar({
  name,
  avatarColor,
  avatarUri,
  size = 44,
  borderColor,
}: ProfileAvatarProps) {
  const initial = (name.trim().charAt(0) || '?').toUpperCase();
  const fontSize = Math.max(12, Math.round(size * 0.44));

  if (avatarUri) {
    return (
      <Image
        source={{ uri: avatarUri }}
        contentFit="cover"
        style={[
          styles.image,
          {
            width: size,
            height: size,
            borderRadius: radius.full,
            backgroundColor: avatarColor,
            borderColor: borderColor ?? 'transparent',
            borderWidth: borderColor ? 1.5 : 0,
          },
        ]}
      />
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: radius.full,
          backgroundColor: avatarColor,
          borderColor: borderColor ?? 'transparent',
          borderWidth: borderColor ? 1.5 : 0,
        },
      ]}
      accessibilityElementsHidden
    >
      <Text style={[styles.letter, { fontSize }]}>{initial}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    overflow: 'hidden',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});

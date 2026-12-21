import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ProfileForm,
  type ProfileFormSubmitValues,
} from '@/components/ProfileForm';
import { AVATAR_COLORS } from '@/data/allergensCatalog';
import { useLanguage } from '@/i18n/LanguageContext';
import { useFamily } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { spacing } from '@/theme/tokens';

export default function ProfileEditorScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const profileId = typeof params.id === 'string' ? params.id : undefined;

  const { colors, fonts } = useTheme();
  const { t } = useLanguage();
  const { profiles, saveProfile, removeProfile } = useFamily();

  const [isDirty, setIsDirty] = useState(false);

  const existing = profileId
    ? profiles.find((p) => p.id === profileId)
    : undefined;

  const defaultColor =
    existing?.avatarColor ??
    AVATAR_COLORS[profiles.length % AVATAR_COLORS.length];

  const requestExit = useCallback(() => {
    if (!isDirty) {
      router.back();
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
      () => {}
    );

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const confirmed = window.confirm(
        `${t('unsavedChangesTitle')}\n\n${t('unsavedChangesBody')}`
      );
      if (confirmed) {
        router.back();
      }
      return;
    }

    Alert.alert(t('unsavedChangesTitle'), t('unsavedChangesBody'), [
      { text: t('unsavedChangesStay'), style: 'cancel' },
      {
        text: t('unsavedChangesDiscard'),
        style: 'destructive',
        onPress: () => {
          router.back();
        },
      },
    ]);
  }, [isDirty, router, t]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (!isDirty) return false;
        requestExit();
        return true;
      }
    );
    return () => subscription.remove();
  }, [isDirty, requestExit]);

  const handleSave = async (values: ProfileFormSubmitValues) => {
    await saveProfile({
      id: existing?.id,
      ...values,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    router.back();
  };

  const handleDelete = existing
    ? async () => {
        await removeProfile(existing.id);
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Warning
        ).catch(() => {});
        router.back();
      }
    : undefined;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <Stack.Screen options={{ gestureEnabled: !isDirty }} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              requestExit();
            }}
            accessibilityRole="button"
            style={styles.backRow}
          >
            <Ionicons name="chevron-back" size={20} color={colors.primary} />
            <Text
              style={[
                styles.backText,
                { color: colors.primary, fontFamily: fonts.bold },
              ]}
            >
              {t('backButton')}
            </Text>
          </Pressable>

          <View style={styles.header}>
            <Text
              style={[
                styles.title,
                { color: colors.text, fontFamily: fonts.displayBold },
              ]}
            >
              {existing ? t('editProfileTitle') : t('newProfileTitle')}
            </Text>
          </View>

          <ProfileForm
            key={existing?.id ?? 'new'}
            initialName={existing?.name ?? ''}
            initialAvatarColor={defaultColor}
            initialAvatarUri={existing?.avatarUri ?? null}
            initialAllergens={existing?.allergens ?? []}
            submitLabel={t('saveProfileButton')}
            onSubmit={handleSave}
            onDelete={handleDelete}
            onDirtyChange={setIsDirty}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    paddingVertical: 4,
  },
  backText: {
    fontSize: 15,
  },
  header: {
    gap: spacing.xs,
  },
  title: {
    fontSize: 27,
    lineHeight: 33,
    letterSpacing: -0.3,
  },
});

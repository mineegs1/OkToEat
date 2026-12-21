import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { BentoCard } from '@/components/BentoCard';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { TactileButton } from '@/components/TactileButton';
import {
  ALLERGENS_CATALOG,
  AVATAR_COLORS,
  getAllergenDisplayName,
} from '@/data/allergensCatalog';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  pickAndCompressLocalImage,
  type ImageSourceMode,
} from '@/services/imageStorageService';
import { createLocalId } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';
import {
  type AllergenSeverity,
  type CatalogAllergen,
  type ProfileAllergen,
} from '@/types/profile';

export interface ProfileFormSubmitValues {
  name: string;
  avatarColor: string;
  avatarUri: string | null;
  allergens: ProfileAllergen[];
}

interface ProfileFormProps {
  initialName?: string;
  initialAvatarColor?: string;
  initialAvatarUri?: string | null;
  initialAllergens?: ProfileAllergen[];
  submitLabel: string;
  onSubmit: (values: ProfileFormSubmitValues) => Promise<void> | void;
  onDelete?: () => Promise<void> | void;
  onDirtyChange?: (isDirty: boolean) => void;
}

function serializeAllergens(list: ProfileAllergen[]): string {
  return JSON.stringify(
    list.map((item) => ({
      catalogId: item.catalogId,
      customName: item.customName,
      severity: item.severity,
      avoidTraces: item.avoidTraces,
    }))
  );
}

function showAlertMessage(title: string, message: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

export function ProfileForm({
  initialName = '',
  initialAvatarColor = AVATAR_COLORS[0],
  initialAvatarUri = null,
  initialAllergens = [],
  submitLabel,
  onSubmit,
  onDelete,
  onDirtyChange,
}: ProfileFormProps) {
  const { colors, fonts } = useTheme();
  const { language, t } = useLanguage();

  const [name, setName] = useState(initialName);
  const [avatarColor, setAvatarColor] = useState(initialAvatarColor);
  const [avatarUri, setAvatarUri] = useState<string | null>(initialAvatarUri);
  const [allergens, setAllergens] = useState<ProfileAllergen[]>(initialAllergens);
  const [customInput, setCustomInput] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [customError, setCustomError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const initialAllergensKey = useMemo(
    () => serializeAllergens(initialAllergens),
    [initialAllergens]
  );

  const isDirty = useMemo(() => {
    if (name.trim() !== initialName.trim()) return true;
    if (avatarColor !== initialAvatarColor) return true;
    if ((avatarUri ?? null) !== (initialAvatarUri ?? null)) return true;
    if (customInput.trim().length > 0) return true;
    return serializeAllergens(allergens) !== initialAllergensKey;
  }, [
    name,
    initialName,
    avatarColor,
    initialAvatarColor,
    avatarUri,
    initialAvatarUri,
    customInput,
    allergens,
    initialAllergensKey,
  ]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const severityOptions: { value: AllergenSeverity; label: string }[] = [
    { value: 'intolerance', label: t('severityIntolerance') },
    { value: 'allergy', label: t('severityAllergy') },
    { value: 'severe', label: t('severitySevere') },
  ];

  const handlePickPhoto = async (source: ImageSourceMode) => {
    const picked = await pickAndCompressLocalImage({
      source,
      maxWidth: 320,
      compress: 0.72,
      aspect: [1, 1],
    });

    if (picked.status === 'picked') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      setAvatarUri(picked.dataUri);
    } else if (picked.status === 'permission_denied') {
      showAlertMessage(
        t('photoPermissionDeniedTitle'),
        t('photoPermissionDeniedBody')
      );
    } else if (picked.status === 'error') {
      showAlertMessage(t('profilePhotoSheetTitle'), t('photoPickError'));
    }
  };

  const handleOpenPhotoMenu = () => {
    Haptics.selectionAsync().catch(() => {});

    // Su Web/Safari Alert.alert non apre nulla: apriamo direttamente il selettore nativo
    // (su iPhone mostra già "Libreria foto / Scatta foto / Scegli file")
    if (Platform.OS === 'web') {
      void handlePickPhoto('library');
      return;
    }

    const buttons: {
      text: string;
      style?: 'default' | 'cancel' | 'destructive';
      onPress?: () => void;
    }[] = [
      {
        text: t('photoTakeCamera'),
        onPress: () => {
          handlePickPhoto('camera');
        },
      },
      {
        text: t('photoChooseLibrary'),
        onPress: () => {
          handlePickPhoto('library');
        },
      },
    ];

    if (avatarUri) {
      buttons.push({
        text: t('photoRemove'),
        style: 'destructive',
        onPress: () => {
          Haptics.selectionAsync().catch(() => {});
          setAvatarUri(null);
        },
      });
    }

    buttons.push({
      text: t('cancelButton'),
      style: 'cancel',
    });

    Alert.alert(
      t('profilePhotoSheetTitle'),
      t('profilePhotoSheetBody'),
      buttons
    );
  };

  const isCatalogSelected = (catalogId: CatalogAllergen['id']) =>
    allergens.some((item) => item.catalogId === catalogId);

  const toggleCatalogAllergen = (item: CatalogAllergen) => {
    Haptics.selectionAsync().catch(() => {});
    setAllergens((prev) => {
      const exists = prev.some((a) => a.catalogId === item.id);
      if (exists) {
        return prev.filter((a) => a.catalogId !== item.id);
      }
      return [
        ...prev,
        {
          id: createLocalId('alg'),
          catalogId: item.id,
          customName: null,
          severity: item.defaultSeverity,
          avoidTraces: item.defaultSeverity === 'severe',
        },
      ];
    });
  };

  const handleAddCustom = () => {
    const trimmed = customInput.trim();
    if (!trimmed) return;

    const normalized = trimmed.toLowerCase();
    const alreadyExists = allergens.some((item) => {
      const existingName = getAllergenDisplayName(item, language).toLowerCase();
      return existingName === normalized;
    });

    if (alreadyExists) {
      setCustomError(t('customDuplicateError'));
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setCustomError(null);
    setAllergens((prev) => [
      ...prev,
      {
        id: createLocalId('alg'),
        catalogId: null,
        customName: trimmed,
        severity: 'allergy',
        avoidTraces: false,
      },
    ]);
    setCustomInput('');
  };

  const updateSeverity = (id: string, severity: AllergenSeverity) => {
    Haptics.selectionAsync().catch(() => {});
    setAllergens((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              severity,
              avoidTraces: severity === 'severe' ? true : item.avoidTraces,
            }
          : item
      )
    );
  };

  const toggleAvoidTraces = (id: string, value: boolean) => {
    Haptics.selectionAsync().catch(() => {});
    setAllergens((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, avoidTraces: value } : item
      )
    );
  };

  const removeAllergen = (id: string) => {
    Haptics.selectionAsync().catch(() => {});
    setAllergens((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = async () => {
    if (isSaving) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError(t('profileNameError'));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {}
      );
      return;
    }

    setNameError(null);
    setIsSaving(true);
    try {
      await onSubmit({
        name: trimmedName,
        avatarColor,
        avatarUri,
        allergens,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = () => {
    if (!onDelete) return;

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const confirmed = window.confirm(
        `${t('deleteProfileConfirmTitle')}\n\n${t('deleteProfileConfirmBody')}`
      );
      if (confirmed) {
        void onDelete();
      }
      return;
    }

    Alert.alert(t('deleteProfileConfirmTitle'), t('deleteProfileConfirmBody'), [
      { text: t('cancelButton'), style: 'cancel' },
      {
        text: t('confirmDeleteButton'),
        style: 'destructive',
        onPress: () => {
          onDelete();
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Nome + Foto profilo + Colore avatar */}
      <BentoCard style={styles.section}>
        <View style={styles.identityRow}>
          <Pressable
            onPress={handleOpenPhotoMenu}
            accessibilityRole="button"
            accessibilityLabel={
              avatarUri
                ? t('profilePhotoButtonChange')
                : t('profilePhotoButtonAdd')
            }
            style={styles.avatarTapWrap}
          >
            <ProfileAvatar
              name={name || '?'}
              avatarColor={avatarColor}
              avatarUri={avatarUri}
              size={64}
              borderColor={colors.borderStrong}
            />
            <View
              style={[
                styles.cameraBadge,
                {
                  backgroundColor: colors.primary,
                  borderColor: colors.surface,
                },
              ]}
            >
              <Ionicons name="camera" size={13} color={colors.onPrimary} />
            </View>
          </Pressable>

          <View style={styles.nameFieldWrap}>
            <Text
              style={[
                styles.label,
                { color: colors.textSecondary, fontFamily: fonts.semiBold },
              ]}
            >
              {t('profileNameLabel')}
            </Text>
            <TextInput
              value={name}
              onChangeText={(value) => {
                setName(value);
                if (nameError) setNameError(null);
              }}
              placeholder={t('profileNamePlaceholder')}
              placeholderTextColor={colors.textMuted}
              maxLength={30}
              returnKeyType="done"
              style={[
                styles.input,
                {
                  color: colors.text,
                  backgroundColor: colors.background,
                  borderColor: nameError ? colors.danger : colors.borderStrong,
                  fontFamily: fonts.semiBold,
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.photoActionsRow}>
          <Pressable
            onPress={handleOpenPhotoMenu}
            accessibilityRole="button"
            style={[
              styles.photoPillBtn,
              {
                backgroundColor: colors.primarySoft,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <Ionicons name="image-outline" size={16} color={colors.primary} />
            <Text
              style={[
                styles.photoPillText,
                { color: colors.primary, fontFamily: fonts.bold },
              ]}
            >
              {avatarUri
                ? t('profilePhotoButtonChange')
                : t('profilePhotoButtonAdd')}
            </Text>
          </Pressable>

          {avatarUri ? (
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setAvatarUri(null);
              }}
              accessibilityRole="button"
              style={[
                styles.photoPillBtn,
                {
                  backgroundColor: colors.dangerSoft,
                  borderColor: colors.dangerBorder,
                },
              ]}
            >
              <Ionicons name="trash-outline" size={15} color={colors.danger} />
              <Text
                style={[
                  styles.photoPillText,
                  { color: colors.dangerText, fontFamily: fonts.bold },
                ]}
              >
                {t('photoRemove')}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {nameError ? (
          <Text
            style={[
              styles.errorText,
              { color: colors.danger, fontFamily: fonts.semiBold },
            ]}
          >
            {nameError}
          </Text>
        ) : null}

        <Text
          style={[
            styles.label,
            { color: colors.textSecondary, fontFamily: fonts.semiBold },
          ]}
        >
          {t('profileAvatarLabel')}
        </Text>
        <View style={styles.colorsRow}>
          {AVATAR_COLORS.map((color) => {
            const selected = avatarColor === color;
            return (
              <Pressable
                key={color}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setAvatarColor(color);
                }}
                accessibilityRole="button"
                accessibilityLabel={color}
                accessibilityState={{ selected }}
                style={[
                  styles.colorDot,
                  { backgroundColor: color },
                  selected && {
                    borderWidth: 3,
                    borderColor: colors.text,
                  },
                ]}
              >
                {selected ? (
                  <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </BentoCard>

      {/* Catalogo 14 allergeni UE + Lattosio */}
      <BentoCard style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text, fontFamily: fonts.display },
            ]}
          >
            {t('euAllergensTitle')}
          </Text>
          <Text
            style={[
              styles.sectionSubtitle,
              { color: colors.textSecondary, fontFamily: fonts.medium },
            ]}
          >
            {t('euAllergensSubtitle')}
          </Text>
        </View>

        <View style={styles.chipsWrap}>
          {ALLERGENS_CATALOG.map((item) => {
            const selected = isCatalogSelected(item.id);
            return (
              <Pressable
                key={item.id}
                onPress={() => toggleCatalogAllergen(item)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: selected
                      ? colors.primarySoft
                      : colors.background,
                    borderColor: selected ? colors.primary : colors.border,
                    borderBottomColor: selected
                      ? colors.primary
                      : colors.borderStrong,
                  },
                ]}
              >
                <Ionicons
                  name={selected ? 'checkmark-circle' : 'add-circle-outline'}
                  size={17}
                  color={selected ? colors.primary : colors.textMuted}
                />
                <Text
                  style={[
                    styles.chipText,
                    {
                      color: selected ? colors.primary : colors.text,
                      fontFamily: selected ? fonts.bold : fonts.medium,
                    },
                  ]}
                >
                  {item.labels[language]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </BentoCard>

      {/* Voce personalizzata */}
      <BentoCard style={styles.section}>
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.text, fontFamily: fonts.display },
          ]}
        >
          {t('customAllergensTitle')}
        </Text>
        <View style={styles.customRow}>
          <TextInput
            value={customInput}
            onChangeText={(value) => {
              setCustomInput(value);
              if (customError) setCustomError(null);
            }}
            placeholder={t('customAllergensPlaceholder')}
            placeholderTextColor={colors.textMuted}
            returnKeyType="done"
            onSubmitEditing={handleAddCustom}
            style={[
              styles.input,
              styles.customInput,
              {
                color: colors.text,
                backgroundColor: colors.background,
                borderColor: customError ? colors.danger : colors.borderStrong,
                fontFamily: fonts.medium,
              },
            ]}
          />
          <Pressable
            onPress={handleAddCustom}
            accessibilityRole="button"
            style={[
              styles.addButton,
              {
                backgroundColor: colors.primary,
                borderColor: colors.primaryPressed,
              },
            ]}
          >
            <Text
              style={[
                styles.addButtonText,
                { color: colors.onPrimary, fontFamily: fonts.bold },
              ]}
            >
              {t('addButton')}
            </Text>
          </Pressable>
        </View>
        {customError ? (
          <Text
            style={[
              styles.errorText,
              { color: colors.danger, fontFamily: fonts.semiBold },
            ]}
          >
            {customError}
          </Text>
        ) : null}
      </BentoCard>

      {/* Gravità e tracce per ogni allergene selezionato */}
      <BentoCard style={styles.section}>
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.text, fontFamily: fonts.display },
          ]}
        >
          {t('selectedAllergensTitle')} ({allergens.length})
        </Text>

        {allergens.length === 0 ? (
          <Text
            style={[
              styles.emptyText,
              { color: colors.textSecondary, fontFamily: fonts.medium },
            ]}
          >
            {t('selectedAllergensEmpty')}
          </Text>
        ) : (
          <View style={styles.selectedList}>
            {allergens.map((item) => (
              <View
                key={item.id}
                style={[
                  styles.selectedItem,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                    borderBottomColor: colors.borderStrong,
                  },
                ]}
              >
                <View style={styles.selectedHeader}>
                  <Text
                    style={[
                      styles.selectedName,
                      { color: colors.text, fontFamily: fonts.bold },
                    ]}
                  >
                    {getAllergenDisplayName(item, language)}
                  </Text>
                  <Pressable
                    onPress={() => removeAllergen(item.id)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={t('deleteProfileButton')}
                  >
                    <Ionicons
                      name="close-circle"
                      size={22}
                      color={colors.textMuted}
                    />
                  </Pressable>
                </View>

                <View
                  style={[
                    styles.severityRow,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  {severityOptions.map((opt) => {
                    const active = item.severity === opt.value;
                    const activeBg =
                      opt.value === 'severe'
                        ? colors.dangerSoft
                        : opt.value === 'allergy'
                          ? colors.warningSoft
                          : colors.primarySoft;
                    const activeText =
                      opt.value === 'severe'
                        ? colors.dangerText
                        : opt.value === 'allergy'
                          ? colors.warningText
                          : colors.primary;

                    return (
                      <Pressable
                        key={opt.value}
                        onPress={() => updateSeverity(item.id, opt.value)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={[
                          styles.severityBtn,
                          active && { backgroundColor: activeBg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.severityText,
                            {
                              color: active ? activeText : colors.textSecondary,
                              fontFamily: active ? fonts.bold : fonts.medium,
                            },
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.tracesRow}>
                  <View style={styles.tracesTextWrap}>
                    <Text
                      style={[
                        styles.tracesLabel,
                        { color: colors.text, fontFamily: fonts.semiBold },
                      ]}
                    >
                      {t('avoidTracesLabel')}
                    </Text>
                    <Text
                      style={[
                        styles.tracesHint,
                        { color: colors.textMuted, fontFamily: fonts.regular },
                      ]}
                    >
                      {t('avoidTracesHint')}
                    </Text>
                  </View>
                  <Switch
                    value={item.avoidTraces}
                    onValueChange={(val) => toggleAvoidTraces(item.id, val)}
                    trackColor={{
                      false: colors.border,
                      true: colors.primary,
                    }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </View>
            ))}
          </View>
        )}
      </BentoCard>

      {/* Azioni finali */}
      <TactileButton
        title={submitLabel}
        icon="checkmark-circle-outline"
        onPress={handleSubmit}
      />

      {onDelete ? (
        <Pressable
          onPress={handleConfirmDelete}
          accessibilityRole="button"
          style={[
            styles.deleteButton,
            {
              backgroundColor: colors.dangerSoft,
              borderColor: colors.dangerBorder,
            },
          ]}
        >
          <Ionicons name="trash-outline" size={18} color={colors.danger} />
          <Text
            style={[
              styles.deleteButtonText,
              { color: colors.dangerText, fontFamily: fonts.bold },
            ]}
          >
            {t('deleteProfileButton')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  section: {
    gap: spacing.md,
  },
  sectionHeader: {
    gap: 4,
  },
  sectionTitle: {
    fontSize: 17,
  },
  sectionSubtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarTapWrap: {
    position: 'relative',
  },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameFieldWrap: {
    flex: 1,
    gap: 6,
  },
  photoActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  photoPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  photoPillText: {
    fontSize: 13,
  },
  label: {
    fontSize: 13,
  },
  input: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    fontSize: 15,
  },
  errorText: {
    fontSize: 13,
  },
  colorsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  colorDot: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderBottomWidth: 3,
  },
  chipText: {
    fontSize: 14,
  },
  customRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  customInput: {
    flex: 1,
  },
  addButton: {
    minHeight: 46,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    fontSize: 14,
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 20,
  },
  selectedList: {
    gap: spacing.md,
  },
  selectedItem: {
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    padding: spacing.md,
    gap: spacing.md,
  },
  selectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  selectedName: {
    fontSize: 15,
    flex: 1,
  },
  severityRow: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.sm,
    borderWidth: 1,
    gap: 4,
  },
  severityBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: radius.sm - 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  severityText: {
    fontSize: 13,
  },
  tracesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  tracesTextWrap: {
    flex: 1,
    gap: 2,
  },
  tracesLabel: {
    fontSize: 14,
  },
  tracesHint: {
    fontSize: 12,
    lineHeight: 16,
  },
  deleteButton: {
    minHeight: 50,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  deleteButtonText: {
    fontSize: 15,
  },
});

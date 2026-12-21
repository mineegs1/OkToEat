import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BentoCard } from '@/components/BentoCard';
import { OkiMascot } from '@/components/OkiMascot';
import { TactileButton } from '@/components/TactileButton';
import { getCachedProduct, saveCachedProduct } from '@/db/database';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  pickAndCompressLocalImage,
  type ImageSourceMode,
} from '@/services/imageStorageService';
import {
  extractLabelTextFromPhoto,
  type OcrErrorCode,
} from '@/services/ocrService';
import {
  isLocalOcrId,
  isValidBarcode,
  sanitizeBarcode,
} from '@/services/openFoodFacts';
import { createLocalId } from '@/store/FamilyContext';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';
import { type Product } from '@/types/product';

type OcrStep = 'camera' | 'processing' | 'review';
type TextMode = 'ingredients' | 'full';

function showAlertMessage(title: string, message: string) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

export default function LabelOcrScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    barcode?: string;
    productName?: string;
    initialIngredients?: string;
  }>();

  const paramBarcode =
    typeof params.barcode === 'string' ? params.barcode.trim() : '';
  const paramProductName =
    typeof params.productName === 'string' ? params.productName.trim() : '';
  const paramInitialIngredients =
    typeof params.initialIngredients === 'string'
      ? params.initialIngredients.trim()
      : '';

  const { colors, fonts } = useTheme();
  const { language, t } = useLanguage();
  const [permission, requestPermission] = useCameraPermissions();

  const cameraRef = useRef<CameraView>(null);
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const [step, setStep] = useState<OcrStep>('camera');
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [productPhotoUri, setProductPhotoUri] = useState<string | null>(null);
  const [productName, setProductName] = useState(paramProductName);
  const [ingredientsText, setIngredientsText] = useState(
    paramInitialIngredients
  );
  const [extractedTrimmed, setExtractedTrimmed] = useState<string | null>(null);
  const [extractedFull, setExtractedFull] = useState<string | null>(null);
  const [wasAutoTrimmed, setWasAutoTrimmed] = useState(false);
  const [textMode, setTextMode] = useState<TextMode>('ingredients');

  const [ocrWarning, setOcrWarning] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Se stiamo aggiornando un prodotto già salvato, precarichiamo la sua foto copertina
  useEffect(() => {
    const sanitized = sanitizeBarcode(paramBarcode);
    const lookupKey = isValidBarcode(sanitized)
      ? sanitized
      : isLocalOcrId(paramBarcode)
        ? paramBarcode
        : null;

    if (!lookupKey) return;

    let active = true;
    getCachedProduct(lookupKey)
      .then((existing) => {
        if (!active || !existing) return;
        if (existing.imageUrl) {
          setProductPhotoUri((prev) => prev ?? existing.imageUrl);
        }
        if (existing.name && !paramProductName) {
          setProductName((prev) => (prev.trim() ? prev : existing.name));
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [paramBarcode, paramProductName]);

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      return () => {
        setIsScreenFocused(false);
        setTorchEnabled(false);
      };
    }, [])
  );

  const getErrorMessage = (code: OcrErrorCode): string => {
    if (code === 'no_text_detected') return t('ocrErrorNoText');
    if (code === 'network_error') return t('ocrErrorNetwork');
    return t('ocrErrorGeneric');
  };

  const handlePickProductPhoto = async (source: ImageSourceMode) => {
    const picked = await pickAndCompressLocalImage({
      source,
      maxWidth: 480,
      compress: 0.72,
      aspect: [1, 1],
    });

    if (picked.status === 'picked') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      setProductPhotoUri(picked.dataUri);
    } else if (picked.status === 'permission_denied') {
      showAlertMessage(
        t('photoPermissionDeniedTitle'),
        t('photoPermissionDeniedBody')
      );
    } else if (picked.status === 'error') {
      showAlertMessage(t('ocrProductPhotoSheetTitle'), t('photoPickError'));
    }
  };

  const handleOpenProductPhotoMenu = () => {
    Haptics.selectionAsync().catch(() => {});

    // Su Web/Safari Alert.alert non apre nulla: apriamo direttamente il selettore nativo
    // (su iPhone mostra già "Libreria foto / Scatta foto / Scegli file")
    if (Platform.OS === 'web') {
      void handlePickProductPhoto('library');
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
          handlePickProductPhoto('camera');
        },
      },
      {
        text: t('photoChooseLibrary'),
        onPress: () => {
          handlePickProductPhoto('library');
        },
      },
    ];

    if (productPhotoUri) {
      buttons.push({
        text: t('photoRemove'),
        style: 'destructive',
        onPress: () => {
          Haptics.selectionAsync().catch(() => {});
          setProductPhotoUri(null);
        },
      });
    }

    buttons.push({
      text: t('cancelButton'),
      style: 'cancel',
    });

    Alert.alert(
      t('ocrProductPhotoSheetTitle'),
      t('ocrProductPhotoSheetBody'),
      buttons
    );
  };

  const handleTakePhoto = async () => {
    if (!cameraRef.current || isCapturing) return;

    setIsCapturing(true);
    setOcrWarning(null);
    setValidationError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    try {
      const picture = await cameraRef.current.takePictureAsync({
        quality: 0.85,
      });

      if (!picture?.uri) {
        setOcrWarning(t('ocrErrorGeneric'));
        setStep('review');
        return;
      }

      setTorchEnabled(false);
      setPhotoUri(picture.uri);
      setStep('processing');

      const extraction = await extractLabelTextFromPhoto(picture.uri, language);

      if (extraction.status === 'success') {
        setExtractedTrimmed(extraction.text);
        setExtractedFull(extraction.fullText);
        setWasAutoTrimmed(extraction.wasTrimmed);
        setTextMode('ingredients');
        setIngredientsText(extraction.text);
        setOcrWarning(null);
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
      } else {
        setWasAutoTrimmed(false);
        setExtractedTrimmed(null);
        setExtractedFull(null);
        setOcrWarning(getErrorMessage(extraction.code));
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Warning
        ).catch(() => {});
      }

      setStep('review');
    } catch {
      setOcrWarning(t('ocrErrorGeneric'));
      setStep('review');
    } finally {
      setIsCapturing(false);
    }
  };

  const handleSwitchTextMode = (mode: TextMode) => {
    if (mode === textMode) return;
    Haptics.selectionAsync().catch(() => {});
    setTextMode(mode);
    if (mode === 'ingredients' && extractedTrimmed !== null) {
      setIngredientsText(extractedTrimmed);
    } else if (mode === 'full' && extractedFull !== null) {
      setIngredientsText(extractedFull);
    }
  };

  const handleOpenManualReview = () => {
    Haptics.selectionAsync().catch(() => {});
    setTorchEnabled(false);
    setOcrWarning(null);
    setValidationError(null);
    setWasAutoTrimmed(false);
    setStep('review');
  };

  const handleRetake = () => {
    Haptics.selectionAsync().catch(() => {});
    setPhotoUri(null);
    setOcrWarning(null);
    setValidationError(null);
    setWasAutoTrimmed(false);
    setStep('camera');
  };

  const handleConfirmAndAnalyze = async () => {
    if (isSaving) return;

    const cleanedIngredients = ingredientsText.trim();
    if (cleanedIngredients.length < 3) {
      setValidationError(t('ocrIngredientsRequiredError'));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {}
      );
      return;
    }

    setValidationError(null);
    setIsSaving(true);

    try {
      const sanitizedParam = sanitizeBarcode(paramBarcode);
      const targetBarcode = isValidBarcode(sanitizedParam)
        ? sanitizedParam
        : isLocalOcrId(paramBarcode)
          ? paramBarcode
          : createLocalId('ocr');

      const existing = await getCachedProduct(targetBarcode);
      const finalName =
        productName.trim() ||
        existing?.name ||
        t('ocrProductDefaultName');

      const nextProduct: Product = {
        barcode: targetBarcode,
        name: finalName,
        brand: existing?.brand ?? null,
        imageUrl: productPhotoUri,
        quantity: existing?.quantity ?? null,
        ingredientsTextIt:
          language === 'it'
            ? cleanedIngredients
            : existing?.ingredientsTextIt ?? null,
        ingredientsTextEn:
          language === 'en'
            ? cleanedIngredients
            : existing?.ingredientsTextEn ?? null,
        ingredientsTextFallback: cleanedIngredients,
        allergensTags: existing?.allergensTags ?? [],
        tracesTags: existing?.tracesTags ?? [],
        ingredientsTags: existing?.ingredientsTags ?? [],
        categoriesTags: existing?.categoriesTags ?? [],
        hasIngredientsData: true,
        fetchedAt: new Date().toISOString(),
        source: 'ocr_manual',
      };

      await saveCachedProduct(nextProduct);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );

      router.replace({
        pathname: '/product',
        params: { barcode: targetBarcode },
      });
    } finally {
      setIsSaving(false);
    }
  };

  // 1. Schermata elaborazione OCR
  if (step === 'processing') {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={['top', 'bottom']}
      >
        <View style={styles.processingContainer}>
          <BentoCard style={styles.processingCard}>
            {photoUri ? (
              <Image
                source={{ uri: photoUri }}
                contentFit="cover"
                style={[
                  styles.processingPreview,
                  { borderColor: colors.border },
                ]}
              />
            ) : null}
            <View style={styles.processingMascotRow}>
              <OkiMascot size={62} mood="inspect" />
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
            <Text
              style={[
                styles.processingTitle,
                { color: colors.text, fontFamily: fonts.displayBold },
              ]}
            >
              {t('ocrProcessingTitle')}
            </Text>
            <Text
              style={[
                styles.processingSubtitle,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {t('ocrProcessingSubtitle')}
            </Text>
          </BentoCard>
        </View>
      </SafeAreaView>
    );
  }

  // 2. Schermata di revisione e conferma obbligatoria del testo
  if (step === 'review') {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={['top', 'bottom']}
      >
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
                router.back();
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
                {t('ocrReviewTitle')}
              </Text>
            </View>

            {/* Avviso obbligatorio di verifica etichetta (tono serio) */}
            <View
              style={[
                styles.safetyBanner,
                {
                  backgroundColor: colors.warningSoft,
                  borderColor: colors.warningBorder,
                },
              ]}
            >
              <Ionicons
                name="warning"
                size={20}
                color={colors.warning}
                style={styles.bannerIcon}
              />
              <Text
                style={[
                  styles.safetyBannerText,
                  { color: colors.warningText, fontFamily: fonts.semiBold },
                ]}
              >
                {t('ocrReviewSafetyBanner')}
              </Text>
            </View>

            {ocrWarning ? (
              <BentoCard
                style={[
                  styles.warningCard,
                  {
                    backgroundColor: colors.dangerSoft,
                    borderColor: colors.dangerBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.warningCardText,
                    { color: colors.dangerText, fontFamily: fonts.semiBold },
                  ]}
                >
                  {ocrWarning}
                </Text>
              </BentoCard>
            ) : null}

            {/* Anteprima foto etichetta scattata per confronto visivo rapido */}
            {photoUri ? (
              <BentoCard style={styles.photoCard}>
                <Image
                  source={{ uri: photoUri }}
                  contentFit="cover"
                  style={[styles.reviewPhoto, { borderColor: colors.border }]}
                />
              </BentoCard>
            ) : null}

            {/* Foto copertina prodotto (opzionale, visibile nel Catalogo personale) */}
            <BentoCard style={styles.formCard}>
              <View style={styles.fieldGroup}>
                <Text
                  style={[
                    styles.label,
                    { color: colors.textSecondary, fontFamily: fonts.semiBold },
                  ]}
                >
                  {t('ocrProductPhotoLabel')}
                </Text>
                <Text
                  style={[
                    styles.photoHintText,
                    { color: colors.textMuted, fontFamily: fonts.regular },
                  ]}
                >
                  {t('ocrProductPhotoHint')}
                </Text>

                <View style={styles.coverRow}>
                  <Pressable
                    onPress={handleOpenProductPhotoMenu}
                    accessibilityRole="button"
                    accessibilityLabel={
                      productPhotoUri
                        ? t('ocrProductPhotoChange')
                        : t('ocrProductPhotoAdd')
                    }
                  >
                    {productPhotoUri ? (
                      <Image
                        source={{ uri: productPhotoUri }}
                        contentFit="cover"
                        style={[
                          styles.coverThumb,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.border,
                          },
                        ]}
                      />
                    ) : (
                      <View
                        style={[
                          styles.coverPlaceholder,
                          {
                            backgroundColor: colors.background,
                            borderColor: colors.borderStrong,
                          },
                        ]}
                      >
                        <Ionicons
                          name="camera-outline"
                          size={26}
                          color={colors.textMuted}
                        />
                      </View>
                    )}
                  </Pressable>

                  <View style={styles.coverActions}>
                    <Pressable
                      onPress={handleOpenProductPhotoMenu}
                      accessibilityRole="button"
                      style={[
                        styles.coverBtn,
                        {
                          backgroundColor: colors.primarySoft,
                          borderColor: colors.borderStrong,
                        },
                      ]}
                    >
                      <Ionicons
                        name="image-outline"
                        size={16}
                        color={colors.primary}
                      />
                      <Text
                        style={[
                          styles.coverBtnText,
                          { color: colors.primary, fontFamily: fonts.bold },
                        ]}
                      >
                        {productPhotoUri
                          ? t('ocrProductPhotoChange')
                          : t('ocrProductPhotoAdd')}
                      </Text>
                    </Pressable>

                    {productPhotoUri ? (
                      <Pressable
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          setProductPhotoUri(null);
                        }}
                        accessibilityRole="button"
                        style={[
                          styles.coverBtn,
                          {
                            backgroundColor: colors.dangerSoft,
                            borderColor: colors.dangerBorder,
                          },
                        ]}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={15}
                          color={colors.danger}
                        />
                        <Text
                          style={[
                            styles.coverBtnText,
                            { color: colors.dangerText, fontFamily: fonts.bold },
                          ]}
                        >
                          {t('photoRemove')}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </View>
            </BentoCard>

            {/* Nome prodotto + Toggle filtro intelligente + Ingredienti modificabili */}
            <BentoCard style={styles.formCard}>
              <View style={styles.fieldGroup}>
                <Text
                  style={[
                    styles.label,
                    { color: colors.textSecondary, fontFamily: fonts.semiBold },
                  ]}
                >
                  {t('ocrProductNameLabel')}
                </Text>
                <TextInput
                  value={productName}
                  onChangeText={setProductName}
                  placeholder={t('ocrProductNamePlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  maxLength={60}
                  returnKeyType="next"
                  style={[
                    styles.input,
                    {
                      color: colors.text,
                      backgroundColor: colors.background,
                      borderColor: colors.borderStrong,
                      fontFamily: fonts.semiBold,
                    },
                  ]}
                />
              </View>

              {wasAutoTrimmed ? (
                <View style={styles.trimControlsWrap}>
                  <View
                    style={[
                      styles.trimInfoBox,
                      {
                        backgroundColor: colors.primarySoft,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name="funnel-outline"
                      size={16}
                      color={colors.primary}
                      style={styles.bannerIcon}
                    />
                    <Text
                      style={[
                        styles.trimInfoText,
                        { color: colors.primary, fontFamily: fonts.semiBold },
                      ]}
                    >
                      {t('ocrAutoTrimmedHint')}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.modeSegment,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Pressable
                      onPress={() => handleSwitchTextMode('ingredients')}
                      accessibilityRole="button"
                      accessibilityState={{
                        selected: textMode === 'ingredients',
                      }}
                      style={[
                        styles.modeBtn,
                        textMode === 'ingredients' && {
                          backgroundColor: colors.surface,
                          borderColor: colors.borderStrong,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.modeBtnText,
                          {
                            color:
                              textMode === 'ingredients'
                                ? colors.primary
                                : colors.textSecondary,
                            fontFamily:
                              textMode === 'ingredients'
                                ? fonts.bold
                                : fonts.medium,
                          },
                        ]}
                      >
                        {t('ocrModeIngredients')}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleSwitchTextMode('full')}
                      accessibilityRole="button"
                      accessibilityState={{ selected: textMode === 'full' }}
                      style={[
                        styles.modeBtn,
                        textMode === 'full' && {
                          backgroundColor: colors.surface,
                          borderColor: colors.borderStrong,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.modeBtnText,
                          {
                            color:
                              textMode === 'full'
                                ? colors.primary
                                : colors.textSecondary,
                            fontFamily:
                              textMode === 'full' ? fonts.bold : fonts.medium,
                          },
                        ]}
                      >
                        {t('ocrModeFullText')}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text
                  style={[
                    styles.label,
                    { color: colors.textSecondary, fontFamily: fonts.semiBold },
                  ]}
                >
                  {t('ocrIngredientsLabel')}
                </Text>
                <TextInput
                  value={ingredientsText}
                  onChangeText={(value) => {
                    setIngredientsText(value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder={t('ocrIngredientsPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  multiline
                  textAlignVertical="top"
                  style={[
                    styles.textArea,
                    {
                      color: colors.text,
                      backgroundColor: colors.background,
                      borderColor: validationError
                        ? colors.danger
                        : colors.borderStrong,
                      fontFamily: fonts.regular,
                    },
                  ]}
                />
                {validationError ? (
                  <Text
                    style={[
                      styles.errorText,
                      { color: colors.danger, fontFamily: fonts.semiBold },
                    ]}
                  >
                    {validationError}
                  </Text>
                ) : null}
              </View>
            </BentoCard>

            <TactileButton
              title={t('ocrConfirmAnalyzeButton')}
              icon="shield-checkmark-outline"
              onPress={handleConfirmAndAnalyze}
            />

            <Pressable
              onPress={handleRetake}
              accessibilityRole="button"
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  borderBottomColor: colors.borderStrong,
                },
              ]}
            >
              <Ionicons
                name="camera-outline"
                size={20}
                color={colors.primary}
              />
              <Text
                style={[
                  styles.secondaryBtnText,
                  { color: colors.primary, fontFamily: fonts.bold },
                ]}
              >
                {t('ocrRetakeButton')}
              </Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // 3. Permesso fotocamera non ancora concesso
  if (!permission || !permission.granted) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={['top', 'bottom']}
      >
        <View style={styles.permissionContainer}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.back();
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

          <BentoCard style={styles.permissionCard}>
            <OkiMascot
              size={72}
              mood="scan"
              showBadge
              badgeColor={colors.primary}
            />
            <Text
              style={[
                styles.permissionTitle,
                { color: colors.text, fontFamily: fonts.displayBold },
              ]}
            >
              {t('scannerPermissionTitle')}
            </Text>
            <Text
              style={[
                styles.permissionBody,
                { color: colors.textSecondary, fontFamily: fonts.medium },
              ]}
            >
              {t('scannerPermissionBody')}
            </Text>
            <TactileButton
              title={t('scannerPermissionButton')}
              icon="checkmark-circle-outline"
              onPress={() => {
                requestPermission();
              }}
            />
          </BentoCard>

          <Pressable
            onPress={handleOpenManualReview}
            accessibilityRole="button"
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderBottomColor: colors.borderStrong,
              },
            ]}
          >
            <Ionicons
              name="create-outline"
              size={20}
              color={colors.primary}
            />
            <Text
              style={[
                styles.secondaryBtnText,
                { color: colors.primary, fontFamily: fonts.bold },
              ]}
            >
              {t('ocrTypeManuallyButton')}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // 4. Fotocamera per scattare la foto all'etichetta (con Torcia grande in basso)
  return (
    <View style={styles.cameraRoot}>
      {isScreenFocused ? (
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torchEnabled}
        />
      ) : null}

      <SafeAreaView style={styles.overlay} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.back();
            }}
            accessibilityRole="button"
            accessibilityLabel={t('backButton')}
            style={styles.circleBtn}
          >
            <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
          </Pressable>

          <Text style={[styles.cameraTitle, { fontFamily: fonts.displayBold }]}>
            {t('ocrScreenTitle')}
          </Text>

          <View style={styles.topSpacer} />
        </View>

        <View style={styles.frameArea}>
          <View style={styles.ocrFrame}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>
          <View style={styles.hintPill}>
            <Text style={[styles.hintText, { fontFamily: fonts.semiBold }]}>
              {t('ocrCameraHint')}
            </Text>
          </View>
        </View>

        {/* Barra in basso nella zona pollice: Torcia + A mano + Scatta */}
        <View style={styles.bottomControls}>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
                () => {}
              );
              setTorchEnabled((prev) => !prev);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: torchEnabled }}
            style={[
              styles.bottomAction,
              torchEnabled && {
                backgroundColor: colors.primary,
                borderColor: colors.primaryPressed,
              },
            ]}
          >
            <Ionicons
              name={torchEnabled ? 'flashlight' : 'flashlight-outline'}
              size={22}
              color={torchEnabled ? colors.onPrimary : '#FFFFFF'}
            />
            <Text
              style={[
                styles.bottomActionText,
                {
                  color: torchEnabled ? colors.onPrimary : '#FFFFFF',
                  fontFamily: fonts.bold,
                },
              ]}
              numberOfLines={1}
            >
              {torchEnabled ? t('scannerTorchOn') : t('scannerTorchOff')}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleOpenManualReview}
            accessibilityRole="button"
            style={styles.bottomAction}
          >
            <Ionicons name="create-outline" size={22} color="#FFFFFF" />
            <Text
              style={[styles.bottomActionText, { fontFamily: fonts.bold }]}
              numberOfLines={1}
            >
              {t('ocrManualShortButton')}
            </Text>
          </Pressable>

          <Pressable
            onPress={handleTakePhoto}
            disabled={isCapturing}
            accessibilityRole="button"
            style={[
              styles.shutterAction,
              {
                backgroundColor: colors.primary,
                borderColor: colors.primaryPressed,
                opacity: isCapturing ? 0.65 : 1,
              },
            ]}
          >
            <Ionicons name="camera" size={22} color={colors.onPrimary} />
            <Text
              style={[
                styles.shutterActionText,
                { color: colors.onPrimary, fontFamily: fonts.displayBold },
              ]}
              numberOfLines={1}
            >
              {t('ocrTakePhotoButton')}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  processingContainer: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  processingCard: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xl,
  },
  processingPreview: {
    width: '100%',
    height: 160,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  processingMascotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  processingTitle: {
    fontSize: 20,
    textAlign: 'center',
  },
  processingSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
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
  safetyBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderBottomWidth: 3,
  },
  bannerIcon: {
    marginTop: 1,
  },
  safetyBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  warningCard: {
    borderWidth: 1.5,
  },
  warningCardText: {
    fontSize: 13,
    lineHeight: 19,
  },
  photoCard: {
    padding: spacing.xs,
  },
  reviewPhoto: {
    width: '100%',
    height: 150,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  formCard: {
    gap: spacing.md,
  },
  fieldGroup: {
    gap: 6,
  },
  photoHintText: {
    fontSize: 12,
    lineHeight: 17,
  },
  coverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: 4,
  },
  coverThumb: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  coverPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverActions: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  coverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: radius.full,
    borderWidth: 1.5,
  },
  coverBtnText: {
    fontSize: 13,
  },
  trimControlsWrap: {
    gap: spacing.sm,
  },
  trimInfoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  trimInfoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  modeSegment: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: spacing.xs,
  },
  modeBtnText: {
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
  textArea: {
    minHeight: 160,
    borderRadius: radius.md,
    borderWidth: 1.5,
    padding: spacing.md,
    fontSize: 15,
    lineHeight: 22,
  },
  errorText: {
    fontSize: 13,
  },
  secondaryBtn: {
    minHeight: 52,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  secondaryBtnText: {
    fontSize: 15,
  },
  permissionContainer: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  permissionCard: {
    gap: spacing.md,
  },
  permissionTitle: {
    fontSize: 23,
    lineHeight: 29,
  },
  permissionBody: {
    fontSize: 15,
    lineHeight: 22,
  },
  cameraRoot: {
    flex: 1,
    backgroundColor: '#000000',
  },
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    padding: spacing.lg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  circleBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: 'rgba(13, 17, 26, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 6,
  },
  topSpacer: {
    width: 44,
  },
  frameArea: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  ocrFrame: {
    width: '94%',
    height: 250,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderColor: '#FFFFFF',
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 16,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 16,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 16,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 16,
  },
  hintPill: {
    backgroundColor: 'rgba(13, 17, 26, 0.76)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: radius.full,
  },
  hintText: {
    color: '#FFFFFF',
    fontSize: 14,
    textAlign: 'center',
  },
  bottomControls: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  bottomAction: {
    flex: 1,
    minHeight: 64,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(13, 17, 26, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
  },
  bottomActionText: {
    color: '#FFFFFF',
    fontSize: 13,
  },
  shutterAction: {
    flex: 1.2,
    minHeight: 64,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  shutterActionText: {
    fontSize: 15,
  },
});

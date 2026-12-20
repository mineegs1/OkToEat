import { Ionicons } from '@expo/vector-icons';
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BentoCard } from '@/components/BentoCard';
import { OkiMascot } from '@/components/OkiMascot';
import { TactileButton } from '@/components/TactileButton';
import { WebBarcodeScanner } from '@/components/WebBarcodeScanner';
import { useAnimatedValue } from '@/hooks/useAnimatedValue';
import { useLanguage } from '@/i18n/LanguageContext';
import { isValidBarcode, sanitizeBarcode } from '@/services/openFoodFacts';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';
import { setWebStatusBarOverride } from '@/utils/webStatusBar';

const IS_WEB = Platform.OS === 'web';
const USE_NATIVE_DRIVER = !IS_WEB;

export default function ScannerScreen() {
  const router = useRouter();
  const { colors, fonts } = useTheme();
  const { language, t } = useLanguage();
  const [permission, requestPermission] = useCameraPermissions();

  const [torchEnabled, setTorchEnabled] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const [webCameraReady, setWebCameraReady] = useState(false);
  const [webCameraError, setWebCameraError] = useState<string | null>(null);
  const [webAttempt, setWebAttempt] = useState(0);

  const scanLockRef = useRef(false);
  const laserAnim = useAnimatedValue(0);

  const cameraReady = IS_WEB ? !webCameraError : Boolean(permission?.granted);

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      scanLockRef.current = false;
      return () => {
        setIsScreenFocused(false);
        setTorchEnabled(false);
      };
    }, [])
  );

  // Su iPhone PWA colora la fascia in alto di nero mentre lo scanner è aperto
  useEffect(() => {
    if (!IS_WEB) return;
    if (isScreenFocused && cameraReady) {
      setWebStatusBarOverride('#000000', true);
    } else {
      setWebStatusBarOverride(null);
    }
    return () => {
      setWebStatusBarOverride(null);
    };
  }, [isScreenFocused, cameraReady]);

  // Animazione leggera del fascio nel mirino solo quando la fotocamera è attiva
  useEffect(() => {
    if (!isScreenFocused || !cameraReady || manualOpen) {
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(laserAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(laserAnim, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    loop.start();
    return () => {
      loop.stop();
    };
  }, [isScreenFocused, cameraReady, manualOpen, laserAnim]);

  const laserTranslateY = laserAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 148],
  });

  const openProduct = useCallback(
    (barcode: string) => {
      router.push({
        pathname: '/product',
        params: { barcode },
      });
    },
    [router]
  );

  const openLabelOcr = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setTorchEnabled(false);
    router.push('/label-ocr');
  }, [router]);

  const processScannedCode = useCallback(
    (rawCode: string) => {
      if (scanLockRef.current || manualOpen) return;
      const clean = sanitizeBarcode(rawCode);
      if (!isValidBarcode(clean)) return;

      scanLockRef.current = true;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      openProduct(clean);
    },
    [manualOpen, openProduct]
  );

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    processScannedCode(result.data);
  };

  const handleManualSubmit = () => {
    const clean = sanitizeBarcode(manualInput);
    if (!isValidBarcode(clean)) {
      setManualError(t('scannerInvalidBarcode'));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => {}
      );
      return;
    }

    setManualError(null);
    setManualOpen(false);
    setManualInput('');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    openProduct(clean);
  };

  const renderManualModal = () => (
    <Modal
      visible={manualOpen}
      transparent
      animationType="slide"
      onRequestClose={() => setManualOpen(false)}
    >
      <KeyboardAvoidingView
        style={styles.modalBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={styles.modalDismissArea}
          onPress={() => setManualOpen(false)}
        />
        <View
          style={[
            styles.modalSheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
            },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text
              style={[
                styles.modalTitle,
                { color: colors.text, fontFamily: fonts.displayBold },
              ]}
            >
              {t('scannerManualTitle')}
            </Text>
            <Pressable
              onPress={() => setManualOpen(false)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('cancelButton')}
            >
              <Ionicons name="close" size={24} color={colors.textMuted} />
            </Pressable>
          </View>

          <Text
            style={[
              styles.modalSubtitle,
              { color: colors.textSecondary, fontFamily: fonts.medium },
            ]}
          >
            {t('scannerManualSubtitle')}
          </Text>

          <TextInput
            value={manualInput}
            onChangeText={(value) => {
              setManualInput(value);
              if (manualError) setManualError(null);
            }}
            placeholder={t('scannerManualPlaceholder')}
            placeholderTextColor={colors.textMuted}
            keyboardType="number-pad"
            maxLength={14}
            autoFocus
            returnKeyType="search"
            onSubmitEditing={handleManualSubmit}
            style={[
              styles.manualInput,
              {
                color: colors.text,
                backgroundColor: colors.background,
                borderColor: manualError ? colors.danger : colors.borderStrong,
                fontFamily: fonts.bold,
              },
            ]}
          />

          {manualError ? (
            <Text
              style={[
                styles.errorText,
                { color: colors.danger, fontFamily: fonts.semiBold },
              ]}
            >
              {manualError}
            </Text>
          ) : null}

          <TactileButton
            title={t('scannerManualSearch')}
            icon="search-outline"
            onPress={handleManualSubmit}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );

  // Stato permesso fotocamera non concesso (o errore fotocamera su Web)
  if (!cameraReady) {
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
              {IS_WEB && webCameraError
                ? webCameraError
                : t('scannerPermissionBody')}
            </Text>
            <TactileButton
              title={
                IS_WEB
                  ? language === 'it'
                    ? 'Riprova fotocamera'
                    : 'Retry camera'
                  : t('scannerPermissionButton')
              }
              icon="checkmark-circle-outline"
              onPress={() => {
                if (IS_WEB) {
                  setWebCameraError(null);
                  setWebCameraReady(false);
                  setWebAttempt((prev) => prev + 1);
                  return;
                }
                requestPermission();
              }}
            />
          </BentoCard>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setManualOpen(true);
            }}
            accessibilityRole="button"
            style={[
              styles.manualFallbackBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderBottomColor: colors.borderStrong,
              },
            ]}
          >
            <Ionicons name="keypad-outline" size={20} color={colors.primary} />
            <Text
              style={[
                styles.manualFallbackText,
                { color: colors.primary, fontFamily: fonts.bold },
              ]}
            >
              {t('scannerManualTitle')}
            </Text>
          </Pressable>

          <Pressable
            onPress={openLabelOcr}
            accessibilityRole="button"
            style={[
              styles.manualFallbackBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderBottomColor: colors.borderStrong,
              },
            ]}
          >
            <Ionicons
              name="document-text-outline"
              size={20}
              color={colors.primary}
            />
            <Text
              style={[
                styles.manualFallbackText,
                { color: colors.primary, fontFamily: fonts.bold },
              ]}
            >
              {t('ocrTypeManuallyButton')}
            </Text>
          </Pressable>
        </View>
        {renderManualModal()}
      </SafeAreaView>
    );
  }

  const hintLabel =
    IS_WEB && !webCameraReady
      ? language === 'it'
        ? 'Avvio fotocamera...'
        : 'Starting camera...'
      : t('scannerHint');

  return (
    <View style={styles.cameraRoot}>
      {isScreenFocused ? (
        IS_WEB ? (
          <WebBarcodeScanner
            key={webAttempt}
            active={isScreenFocused}
            torchEnabled={torchEnabled}
            onBarcodeScanned={processScannedCode}
            onReady={() => setWebCameraReady(true)}
            onError={(message) => {
              setWebCameraReady(false);
              setWebCameraError(message);
            }}
          />
        ) : (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            enableTorch={torchEnabled}
            barcodeScannerSettings={{
              barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128'],
            }}
            onBarcodeScanned={handleBarcodeScanned}
          />
        )
      ) : null}

      <SafeAreaView style={styles.overlay} edges={['top', 'bottom']}>
        {/* Intestazione semitrasparente */}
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
          <Text
            style={[styles.scannerTitle, { fontFamily: fonts.displayBold }]}
          >
            {t('scannerTitle')}
          </Text>
          <View style={styles.topSpacer} />
        </View>

        {/* Mirino centrale con fascio ottanio animato */}
        <View style={styles.frameArea}>
          <View style={styles.viewfinder}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />

            <Animated.View
              pointerEvents="none"
              style={[
                styles.laserLine,
                {
                  backgroundColor: colors.accent,
                  transform: [{ translateY: laserTranslateY }],
                },
              ]}
            />
          </View>
          <View style={styles.hintPill}>
            <Text style={[styles.hintText, { fontFamily: fonts.semiBold }]}>
              {hintLabel}
            </Text>
          </View>
        </View>

        {/* 3 comandi ergonomici in basso nella zona del pollice */}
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
              styles.controlAction,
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
                styles.controlActionText,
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
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
                () => {}
              );
              setManualOpen(true);
            }}
            accessibilityRole="button"
            style={styles.controlAction}
          >
            <Ionicons name="keypad-outline" size={22} color="#FFFFFF" />
            <Text
              style={[styles.controlActionText, { fontFamily: fonts.bold }]}
              numberOfLines={1}
            >
              {t('scannerManualButton')}
            </Text>
          </Pressable>

          <Pressable
            onPress={openLabelOcr}
            accessibilityRole="button"
            style={styles.controlAction}
          >
            <Ionicons name="document-text-outline" size={22} color="#FFFFFF" />
            <Text
              style={[styles.controlActionText, { fontFamily: fonts.bold }]}
              numberOfLines={1}
            >
              {t('scannerOcrButton')}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>

      {renderManualModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  permissionContainer: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.lg,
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
  manualFallbackBtn: {
    minHeight: 54,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  manualFallbackText: {
    fontSize: 15,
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
  scannerTitle: {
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
  viewfinder: {
    width: 270,
    height: 170,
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
  laserLine: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 3,
    borderRadius: radius.full,
    opacity: 0.9,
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
  controlAction: {
    flex: 1,
    minHeight: 64,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: 'rgba(13, 17, 26, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  controlActionText: {
    color: '#FFFFFF',
    fontSize: 13,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 17, 32, 0.6)',
    justifyContent: 'flex-end',
  },
  modalDismissArea: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: 1.5,
    padding: spacing.xl,
    gap: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 22,
  },
  modalSubtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  manualInput: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    fontSize: 18,
    letterSpacing: 1,
  },
  errorText: {
    fontSize: 13,
  },
});

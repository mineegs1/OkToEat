import { Ionicons } from '@expo/vector-icons';
import {
    CameraView,
    useCameraPermissions,
    type BarcodeScanningResult,
} from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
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
import { TactileButton } from '@/components/TactileButton';
import { useLanguage } from '@/i18n/LanguageContext';
import { isValidBarcode, sanitizeBarcode } from '@/services/openFoodFacts';
import { useTheme } from '@/theme/ThemeContext';
import { radius, spacing } from '@/theme/tokens';

export default function ScannerScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [permission, requestPermission] = useCameraPermissions();

  const [torchEnabled, setTorchEnabled] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const scanLockRef = useRef(false);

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

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (scanLockRef.current || manualOpen) return;
    const clean = sanitizeBarcode(result.data);
    if (!isValidBarcode(clean)) return;

    scanLockRef.current = true;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    openProduct(clean);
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
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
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

          <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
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
                borderColor: manualError ? colors.danger : colors.border,
              },
            ]}
          />

          {manualError ? (
            <Text style={[styles.errorText, { color: colors.danger }]}>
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

  // Stato permesso fotocamera non ancora concesso
  if (!permission || !permission.granted) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={['top', 'bottom']}
      >
        <View style={styles.permissionContainer}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            style={styles.backRow}
          >
            <Ionicons name="chevron-back" size={20} color={colors.primary} />
            <Text style={[styles.backText, { color: colors.primary }]}>
              {t('backButton')}
            </Text>
          </Pressable>

          <BentoCard style={styles.permissionCard}>
            <View
              style={[
                styles.permissionIconWrap,
                { backgroundColor: colors.primarySoft },
              ]}
            >
              <Ionicons name="camera-outline" size={30} color={colors.primary} />
            </View>
            <Text style={[styles.permissionTitle, { color: colors.text }]}>
              {t('scannerPermissionTitle')}
            </Text>
            <Text
              style={[styles.permissionBody, { color: colors.textSecondary }]}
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
            onPress={() => setManualOpen(true)}
            accessibilityRole="button"
            style={[
              styles.manualFallbackBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Ionicons name="keypad-outline" size={20} color={colors.primary} />
            <Text
              style={[styles.manualFallbackText, { color: colors.primary }]}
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
              },
            ]}
          >
            <Ionicons
              name="document-text-outline"
              size={20}
              color={colors.primary}
            />
            <Text
              style={[styles.manualFallbackText, { color: colors.primary }]}
            >
              {t('ocrTypeManuallyButton')}
            </Text>
          </Pressable>
        </View>
        {renderManualModal()}
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.cameraRoot}>
      {isScreenFocused ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torchEnabled}
          barcodeScannerSettings={{
            barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128'],
          }}
          onBarcodeScanned={handleBarcodeScanned}
        />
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
          <Text style={styles.scannerTitle}>{t('scannerTitle')}</Text>
          <View style={styles.topSpacer} />
        </View>

        {/* Mirino centrale */}
        <View style={styles.frameArea}>
          <View style={styles.viewfinder}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>
          <View style={styles.hintPill}>
            <Text style={styles.hintText}>{t('scannerHint')}</Text>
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
              torchEnabled && { backgroundColor: colors.primary },
            ]}
          >
            <Ionicons
              name={torchEnabled ? 'flashlight' : 'flashlight-outline'}
              size={22}
              color="#FFFFFF"
            />
            <Text style={styles.controlActionText} numberOfLines={1}>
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
            <Text style={styles.controlActionText} numberOfLines={1}>
              {t('scannerManualButton')}
            </Text>
          </Pressable>

          <Pressable
            onPress={openLabelOcr}
            accessibilityRole="button"
            style={styles.controlAction}
          >
            <Ionicons name="document-text-outline" size={22} color="#FFFFFF" />
            <Text style={styles.controlActionText} numberOfLines={1}>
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
    fontWeight: '600',
  },
  permissionCard: {
    gap: spacing.md,
  },
  permissionIconWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  permissionBody: {
    fontSize: 15,
    lineHeight: 22,
  },
  manualFallbackBtn: {
    minHeight: 54,
    borderRadius: radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  manualFallbackText: {
    fontSize: 15,
    fontWeight: '700',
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
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scannerTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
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
  hintPill: {
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: radius.full,
  },
  hintText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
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
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  controlActionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalDismissArea: {
    flex: 1,
  },
  modalSheet: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderTopWidth: 1,
    padding: spacing.xl,
    gap: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  modalSubtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  manualInput: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: 1,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
});

import { Ionicons } from '@expo/vector-icons';
import {
  type BarcodeScanningResult,
  CameraView,
  useCameraPermissions,
} from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  type ComponentRef,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  type LayoutChangeEvent,
  Modal,
  PixelRatio,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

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
const VIEWFINDER_TOLERANCE = 24;
const CONFIRM_WINDOW_MS = 800;

type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export default function ScannerScreen() {
  const router = useRouter();
  const { colors, fonts } = useTheme();
  const { language, t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();

  const [torchEnabled, setTorchEnabled] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const [webCameraReady, setWebCameraReady] = useState(false);
  const [webCameraError, setWebCameraError] = useState<string | null>(null);
  const [webAttempt, setWebAttempt] = useState(0);
  const [outsideFrameHint, setOutsideFrameHint] = useState(false);

  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [backdropHeight, setBackdropHeight] = useState(0);
  const [maxBackdropHeight, setMaxBackdropHeight] = useState(0);

  const scanLockRef = useRef(false);
  const lastCandidateRef = useRef<{ code: string; at: number } | null>(null);
  const outsideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cameraRootRef = useRef<ComponentRef<typeof View>>(null);
  const viewfinderRef = useRef<ComponentRef<typeof View>>(null);
  const cameraRootRectRef = useRef<Rect | null>(null);
  const viewfinderRectRef = useRef<Rect | null>(null);
  const laserAnim = useAnimatedValue(0);

  const cameraReady = IS_WEB ? !webCameraError : Boolean(permission?.granted);

  const clearOutsideHintTimer = useCallback(() => {
    if (outsideTimerRef.current) {
      clearTimeout(outsideTimerRef.current);
      outsideTimerRef.current = null;
    }
  }, []);

  const openManualModal = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    lastCandidateRef.current = null;
    setOutsideFrameHint(false);
    clearOutsideHintTimer();
    setManualOpen(true);
  }, [clearOutsideHintTimer]);

  const closeManualModal = useCallback(() => {
    setManualOpen(false);
    setKeyboardHeight(0);
    setManualError(null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      scanLockRef.current = false;
      lastCandidateRef.current = null;
      setOutsideFrameHint(false);
      return () => {
        setIsScreenFocused(false);
        setTorchEnabled(false);
        lastCandidateRef.current = null;
        clearOutsideHintTimer();
      };
    }, [clearOutsideHintTimer])
  );

  useEffect(() => {
    return () => {
      clearOutsideHintTimer();
    };
  }, [clearOutsideHintTimer]);

  // Su Android misura la tastiera per sollevare sempre il modale codice manuale sopra il tastierino
  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const showSub = Keyboard.addListener('keyboardDidShow', (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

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

  const measureViewfinder = useCallback(() => {
    if (IS_WEB) return;
    const rootNode = cameraRootRef.current;
    const vfNode = viewfinderRef.current;
    if (!rootNode || !vfNode) return;

    rootNode.measureInWindow(
      (rx: number, ry: number, rw: number, rh: number) => {
        if (rw <= 0 || rh <= 0) return;
        cameraRootRectRef.current = { x: rx, y: ry, width: rw, height: rh };

        vfNode.measureInWindow(
          (vx: number, vy: number, vw: number, vh: number) => {
            if (vw <= 0 || vh <= 0) return;
            viewfinderRectRef.current = {
              x: vx - rx,
              y: vy - ry,
              width: vw,
              height: vh,
            };
          }
        );
      }
    );
  }, []);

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
      lastCandidateRef.current = null;
      setOutsideFrameHint(false);
      clearOutsideHintTimer();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {}
      );
      openProduct(clean);
    },
    [manualOpen, openProduct, clearOutsideHintTimer]
  );

  const isBarcodeInsideViewfinder = useCallback(
    (result: BarcodeScanningResult): boolean => {
      const rootRect = cameraRootRectRef.current;
      const vfRect = viewfinderRectRef.current;
      if (!rootRect || !vfRect) {
        return true;
      }

      let cx: number | null = null;
      let cy: number | null = null;

      if (
        result.bounds?.origin &&
        result.bounds?.size &&
        typeof result.bounds.origin.x === 'number' &&
        typeof result.bounds.origin.y === 'number' &&
        typeof result.bounds.size.width === 'number' &&
        typeof result.bounds.size.height === 'number' &&
        (result.bounds.size.width !== 0 || result.bounds.size.height !== 0)
      ) {
        cx = result.bounds.origin.x + result.bounds.size.width / 2;
        cy = result.bounds.origin.y + result.bounds.size.height / 2;
      } else if (result.cornerPoints && result.cornerPoints.length > 0) {
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;

        for (const pt of result.cornerPoints) {
          if (typeof pt?.x === 'number' && typeof pt?.y === 'number') {
            if (pt.x < minX) minX = pt.x;
            if (pt.x > maxX) maxX = pt.x;
            if (pt.y < minY) minY = pt.y;
            if (pt.y > maxY) maxY = pt.y;
          }
        }

        if (Number.isFinite(minX) && Number.isFinite(minY)) {
          cx = (minX + maxX) / 2;
          cy = (minY + maxY) / 2;
        }
      }

      if (cx === null || cy === null || (cx === 0 && cy === 0)) {
        return true;
      }

      // Supporta sia coordinate normalizzate (0..1) sia pixel fisici su dispositivi particolari
      if (cx > 0 && cx <= 1 && cy > 0 && cy <= 1) {
        cx *= rootRect.width;
        cy *= rootRect.height;
      } else if (cx > rootRect.width * 1.1 || cy > rootRect.height * 1.1) {
        const ratio = PixelRatio.get();
        if (ratio > 1) {
          cx /= ratio;
          cy /= ratio;
        }
      }

      const minX = vfRect.x - VIEWFINDER_TOLERANCE;
      const maxX = vfRect.x + vfRect.width + VIEWFINDER_TOLERANCE;
      const minY = vfRect.y - VIEWFINDER_TOLERANCE;
      const maxY = vfRect.y + vfRect.height + VIEWFINDER_TOLERANCE;

      return cx >= minX && cx <= maxX && cy >= minY && cy <= maxY;
    },
    []
  );

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (scanLockRef.current || manualOpen) return;
    const clean = sanitizeBarcode(result.data);
    if (!isValidBarcode(clean)) return;

    if (!isBarcodeInsideViewfinder(result)) {
      lastCandidateRef.current = null;
      setOutsideFrameHint(true);
      clearOutsideHintTimer();
      outsideTimerRef.current = setTimeout(() => {
        setOutsideFrameHint(false);
        outsideTimerRef.current = null;
      }, 900);
      return;
    }

    const now = Date.now();
    const prev = lastCandidateRef.current;
    if (prev && prev.code === clean && now - prev.at <= CONFIRM_WINDOW_MS) {
      processScannedCode(clean);
      return;
    }

    lastCandidateRef.current = { code: clean, at: now };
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
    setKeyboardHeight(0);
    setManualInput('');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    openProduct(clean);
  };

  const handleModalBackdropLayout = (event: LayoutChangeEvent) => {
    const h = event.nativeEvent.layout.height;
    setBackdropHeight(h);
    if (keyboardHeight === 0) {
      setMaxBackdropHeight((prev) => (h > prev ? h : prev));
    }
  };

  const referenceHeight =
    maxBackdropHeight > 0 ? maxBackdropHeight : Dimensions.get('window').height;
  const osKeyboardResize =
    Platform.OS === 'android' && backdropHeight > 0
      ? Math.max(0, referenceHeight - backdropHeight)
      : 0;
  const androidKeyboardOffset =
    Platform.OS === 'android' && manualOpen && keyboardHeight > 0
      ? Math.max(0, keyboardHeight - osKeyboardResize)
      : 0;

  const renderManualModal = () => (
    <Modal
      visible={manualOpen}
      transparent
      statusBarTranslucent
      animationType="slide"
      onRequestClose={closeManualModal}
    >
      <KeyboardAvoidingView
        style={[
          styles.modalBackdrop,
          androidKeyboardOffset > 0 && { paddingBottom: androidKeyboardOffset },
        ]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        onLayout={handleModalBackdropLayout}
      >
        <Pressable style={styles.modalDismissArea} onPress={closeManualModal} />
        <View
          style={[
            styles.modalSheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
              paddingBottom:
                spacing.xl + (androidKeyboardOffset > 0 ? 0 : insets.bottom),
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
              onPress={closeManualModal}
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
            onPress={openManualModal}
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
      : outsideFrameHint
        ? language === 'it'
          ? 'Centra il codice nel riquadro'
          : 'Center the barcode in the frame'
        : t('scannerHint');

  return (
    <View
      ref={cameraRootRef}
      style={styles.cameraRoot}
      onLayout={measureViewfinder}
    >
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
          <View
            ref={viewfinderRef}
            style={styles.viewfinder}
            onLayout={measureViewfinder}
          >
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
          <View
            style={[
              styles.hintPill,
              outsideFrameHint && { borderColor: colors.accent },
            ]}
          >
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
            onPress={openManualModal}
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

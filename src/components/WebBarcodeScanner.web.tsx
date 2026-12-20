import {
    BrowserMultiFormatReader,
    type IScannerControls,
} from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
  
  export interface WebBarcodeScannerProps {
    active: boolean;
    torchEnabled: boolean;
    onBarcodeScanned: (code: string) => void;
    onReady?: () => void;
    onError?: (message: string) => void;
  }
  
  const FOOD_BARCODE_FORMATS = [
    BarcodeFormat.EAN_13,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_A,
    BarcodeFormat.UPC_E,
    BarcodeFormat.CODE_128,
  ];
  
  export function WebBarcodeScanner({
    active,
    torchEnabled,
    onBarcodeScanned,
    onReady,
    onError,
  }: WebBarcodeScannerProps) {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const controlsRef = useRef<IScannerControls | null>(null);
    const onScannedRef = useRef(onBarcodeScanned);
    const onReadyRef = useRef(onReady);
    const onErrorRef = useRef(onError);
    const torchRef = useRef(torchEnabled);
  
    useEffect(() => {
      onScannedRef.current = onBarcodeScanned;
      onReadyRef.current = onReady;
      onErrorRef.current = onError;
      torchRef.current = torchEnabled;
    }, [onBarcodeScanned, onReady, onError, torchEnabled]);
  
    useEffect(() => {
      if (!active) return;
  
      let cancelled = false;
  
      const startScanner = async () => {
        if (
          typeof navigator === 'undefined' ||
          !navigator.mediaDevices?.getUserMedia
        ) {
          onErrorRef.current?.(
            'Fotocamera non disponibile in questo browser. Usa inserimento manuale o OCR.'
          );
          return;
        }
  
        const videoElement = videoRef.current;
        if (!videoElement) return;
  
        const hints = new Map<DecodeHintType, unknown>();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, FOOD_BARCODE_FORMATS);
        hints.set(DecodeHintType.TRY_HARDER, true);
  
        const reader = new BrowserMultiFormatReader(hints, {
          delayBetweenScanAttempts: 180,
          delayBetweenScanSuccess: 600,
        });
  
        try {
          const controls = await reader.decodeFromConstraints(
            {
              audio: false,
              video: {
                facingMode: { ideal: 'environment' },
                width: { ideal: 1280 },
                height: { ideal: 720 },
              },
            },
            videoElement,
            (result) => {
              if (cancelled || !result) return;
              const text = result.getText();
              if (text) {
                onScannedRef.current(text);
              }
            }
          );
  
          if (cancelled) {
            controls.stop();
            return;
          }
  
          controlsRef.current = controls;
  
          if (torchRef.current && controls.switchTorch) {
            controls.switchTorch(true).catch(() => {});
          }
  
          onReadyRef.current?.();
        } catch (err) {
          if (cancelled) return;
          const name = err instanceof Error ? err.name : '';
          if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
            onErrorRef.current?.(
              'Permesso fotocamera negato. Consentilo dalle impostazioni del browser e riprova.'
            );
          } else {
            onErrorRef.current?.(
              'Impossibile avviare la fotocamera. Puoi comunque inserire il codice manualmente o leggere l’etichetta.'
            );
          }
        }
      };
  
      void startScanner();
  
      return () => {
        cancelled = true;
        controlsRef.current?.stop();
        controlsRef.current = null;
      };
    }, [active]);
  
    useEffect(() => {
      const controls = controlsRef.current;
      if (!controls?.switchTorch) return;
      controls.switchTorch(torchEnabled).catch(() => {});
    }, [torchEnabled]);
  
    return (
      <View style={StyleSheet.absoluteFill}>
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          }}
        />
      </View>
    );
  }
  
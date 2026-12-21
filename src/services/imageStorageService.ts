import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export type ImageSourceMode = 'camera' | 'library';

export type ImagePickResult =
  | { status: 'picked'; dataUri: string }
  | { status: 'cancelled' }
  | { status: 'permission_denied' }
  | { status: 'error' };

interface PickImageOptions {
  source: ImageSourceMode;
  maxWidth: number;
  compress?: number;
  aspect?: [number, number];
}

let activeWebPickerCleanup: (() => void) | null = null;

function compressWebImageFile(
  file: File,
  maxWidth: number,
  compress: number,
  aspect: [number, number]
): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = document.createElement('img');

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
    };

    img.onload = () => {
      try {
        const naturalWidth = img.naturalWidth || img.width;
        const naturalHeight = img.naturalHeight || img.height;
        if (naturalWidth <= 0 || naturalHeight <= 0) {
          cleanup();
          reject(new Error('Invalid image dimensions'));
          return;
        }

        let sx = 0;
        let sy = 0;
        let sw = naturalWidth;
        let sh = naturalHeight;
        let targetW = naturalWidth;
        let targetH = naturalHeight;

        if (aspect[0] === aspect[1]) {
          const cropSize = Math.min(naturalWidth, naturalHeight);
          sx = (naturalWidth - cropSize) / 2;
          sy = (naturalHeight - cropSize) / 2;
          sw = cropSize;
          sh = cropSize;
          targetW = Math.min(maxWidth, cropSize);
          targetH = targetW;
        } else {
          const scale = naturalWidth > maxWidth ? maxWidth / naturalWidth : 1;
          targetW = Math.max(1, Math.round(naturalWidth * scale));
          targetH = Math.max(1, Math.round(naturalHeight * scale));
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          cleanup();
          reject(new Error('Canvas context unavailable'));
          return;
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

        const dataUri = canvas.toDataURL('image/jpeg', compress);
        cleanup();
        resolve(dataUri);
      } catch (err) {
        cleanup();
        reject(err);
      }
    };

    img.onerror = () => {
      cleanup();
      reject(new Error('Failed to load selected image'));
    };

    img.src = objectUrl;
  });
}

function pickWebImage({
  source,
  maxWidth,
  compress,
  aspect,
}: {
  source: ImageSourceMode;
  maxWidth: number;
  compress: number;
  aspect: [number, number];
}): Promise<ImagePickResult> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve({ status: 'error' });
      return;
    }

    if (activeWebPickerCleanup) {
      activeWebPickerCleanup();
      activeWebPickerCleanup = null;
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (source === 'camera') {
      input.setAttribute('capture', 'environment');
    }

    input.style.position = 'fixed';
    input.style.left = '-9999px';
    input.style.top = '-9999px';
    input.style.opacity = '0';
    input.style.pointerEvents = 'none';

    let settled = false;

    const finish = (result: ImagePickResult) => {
      if (settled) return;
      settled = true;
      input.removeEventListener('change', handleChange);
      input.removeEventListener('cancel', handleCancel);
      if (input.parentNode) {
        input.parentNode.removeChild(input);
      }
      if (activeWebPickerCleanup === cancelActive) {
        activeWebPickerCleanup = null;
      }
      resolve(result);
    };

    const cancelActive = () => {
      finish({ status: 'cancelled' });
    };

    const handleCancel = () => {
      finish({ status: 'cancelled' });
    };

    const handleChange = () => {
      const file = input.files?.[0];
      if (!file) {
        finish({ status: 'cancelled' });
        return;
      }

      compressWebImageFile(file, maxWidth, compress, aspect)
        .then((dataUri) => {
          finish({ status: 'picked', dataUri });
        })
        .catch(() => {
          finish({ status: 'error' });
        });
    };

    activeWebPickerCleanup = cancelActive;
    input.addEventListener('change', handleChange);
    input.addEventListener('cancel', handleCancel);
    document.body.appendChild(input);

    // Deve essere invocato in modo sincrono nel tap dell'utente per Safari iOS
    input.click();
  });
}

export async function pickAndCompressLocalImage({
  source,
  maxWidth,
  compress = 0.68,
  aspect = [1, 1],
}: PickImageOptions): Promise<ImagePickResult> {
  if (Platform.OS === 'web') {
    return pickWebImage({ source, maxWidth, compress, aspect });
  }

  try {
    const permission =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      return { status: 'permission_denied' };
    }

    const pickerOptions: ImagePicker.ImagePickerOptions = {
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect,
      quality: 0.85,
    };

    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(pickerOptions)
        : await ImagePicker.launchImageLibraryAsync(pickerOptions);

    if (result.canceled || !result.assets?.[0]?.uri) {
      return { status: 'cancelled' };
    }

    const context = ImageManipulator.manipulate(result.assets[0].uri);
    context.resize({ width: maxWidth });
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({
      compress,
      format: SaveFormat.JPEG,
      base64: true,
    });

    if (!saved.base64) {
      return { status: 'error' };
    }

    return {
      status: 'picked',
      dataUri: `data:image/jpeg;base64,${saved.base64}`,
    };
  } catch {
    return { status: 'error' };
  }
}

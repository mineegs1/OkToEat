import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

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

export async function pickAndCompressLocalImage({
  source,
  maxWidth,
  compress = 0.68,
  aspect = [1, 1],
}: PickImageOptions): Promise<ImagePickResult> {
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

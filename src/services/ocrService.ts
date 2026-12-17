import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { type Language } from '@/i18n/translations';
import {
    cleanRawOcrText,
    extractIngredientsSection,
} from '@/services/ocrTextParser';

const OCR_SPACE_ENDPOINT = 'https://api.ocr.space/parse/image';
const OCR_TIMEOUT_MS = 22_000;
const OCR_MAX_WIDTH = 1280;

export type OcrErrorCode =
  | 'no_text_detected'
  | 'network_error'
  | 'provider_error'
  | 'image_error';

export type OcrExtractionResult =
  | {
      status: 'success';
      text: string;
      fullText: string;
      wasTrimmed: boolean;
      providerName: string;
    }
  | {
      status: 'error';
      code: OcrErrorCode;
      message: string;
    };

export interface OcrProvider {
  readonly name: string;
  extractText(imageUri: string, language: Language): Promise<OcrExtractionResult>;
}

interface OcrSpaceParsedItem {
  ParsedText?: string;
  ErrorMessage?: string;
}

interface OcrSpaceResponse {
  IsErroredOnProcessing?: boolean;
  ErrorMessage?: string[] | string;
  ParsedResults?: OcrSpaceParsedItem[];
}

export function cleanOcrIngredientsText(rawText: string): string {
  return cleanRawOcrText(rawText);
}

async function compressImageToBase64(imageUri: string): Promise<string | null> {
  const context = ImageManipulator.manipulate(imageUri);
  context.resize({ width: OCR_MAX_WIDTH });
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    compress: 0.68,
    format: SaveFormat.JPEG,
    base64: true,
  });

  return saved.base64 ?? null;
}

export class OcrSpaceProvider implements OcrProvider {
  readonly name = 'OCR.space';

  private getApiKey(): string {
    const envKey = process.env.EXPO_PUBLIC_OCR_SPACE_API_KEY?.trim();
    return envKey && envKey.length > 0 ? envKey : 'helloworld';
  }

  async extractText(
    imageUri: string,
    language: Language
  ): Promise<OcrExtractionResult> {
    let base64: string | null = null;

    try {
      base64 = await compressImageToBase64(imageUri);
    } catch (error) {
      return {
        status: 'error',
        code: 'image_error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to prepare image for OCR',
      };
    }

    if (!base64) {
      return {
        status: 'error',
        code: 'image_error',
        message: 'Empty image payload',
      };
    }

    const controller = new AbortController();
    const timeoutId: ReturnType<typeof setTimeout> = setTimeout(
      () => controller.abort(),
      OCR_TIMEOUT_MS
    );

    try {
      const formData = new FormData();
      formData.append('base64Image', `data:image/jpeg;base64,${base64}`);
      formData.append('language', language === 'it' ? 'ita' : 'eng');
      formData.append('OCREngine', '2');
      formData.append('scale', 'true');
      formData.append('isOverlayRequired', 'false');

      const response = await fetch(OCR_SPACE_ENDPOINT, {
        method: 'POST',
        headers: {
          apikey: this.getApiKey(),
        },
        body: formData,
        signal: controller.signal,
      });

      if (!response.ok) {
        return {
          status: 'error',
          code: 'provider_error',
          message: `HTTP ${response.status}`,
        };
      }

      const data = (await response.json()) as OcrSpaceResponse;

      if (data.IsErroredOnProcessing) {
        const msg = Array.isArray(data.ErrorMessage)
          ? data.ErrorMessage.join(' ')
          : data.ErrorMessage || 'OCR processing error';
        return {
          status: 'error',
          code: 'provider_error',
          message: msg,
        };
      }

      const rawText = (data.ParsedResults ?? [])
        .map((item) => item.ParsedText ?? '')
        .join('\n');

      const parsed = extractIngredientsSection(rawText);

      if (parsed.fullCleanedText.length < 3) {
        return {
          status: 'error',
          code: 'no_text_detected',
          message: 'No readable text detected in image',
        };
      }

      return {
        status: 'success',
        text: parsed.extractedText,
        fullText: parsed.fullCleanedText,
        wasTrimmed: parsed.wasTrimmed,
        providerName: this.name,
      };
    } catch (error) {
      return {
        status: 'error',
        code: 'network_error',
        message:
          error instanceof Error ? error.message : 'Network error during OCR',
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

let activeOcrProvider: OcrProvider = new OcrSpaceProvider();

export function setOcrProvider(provider: OcrProvider): void {
  activeOcrProvider = provider;
}

export async function extractLabelTextFromPhoto(
  imageUri: string,
  language: Language
): Promise<OcrExtractionResult> {
  return activeOcrProvider.extractText(imageUri, language);
}

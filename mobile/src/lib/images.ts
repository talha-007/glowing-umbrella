import * as FileSystem from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import {
  IMAGE_MAX_WIDTH,
  IMAGE_QUALITY_STEPS,
  MAX_IMAGE_BYTES,
} from '../constants/images';

export class ImageTooLargeError extends Error {
  constructor(public readonly sizeBytes: number) {
    super(`Image must be under ${MAX_IMAGE_BYTES} bytes (got ${sizeBytes})`);
    this.name = 'ImageTooLargeError';
  }
}

export type CompressedImage = {
  uri: string;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: 'image/jpeg';
};

async function getFileSize(uri: string): Promise<number> {
  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists || info.size == null) {
    throw new Error('Could not read image file size');
  }
  return info.size;
}

/**
 * Resize and compress until the file is ≤ MAX_IMAGE_BYTES (1 MB).
 */
export async function compressImageForUpload(
  sourceUri: string,
): Promise<CompressedImage> {
  let uri = sourceUri;
  let width = IMAGE_MAX_WIDTH;
  let height = IMAGE_MAX_WIDTH;
  let sizeBytes = await getFileSize(uri);

  if (sizeBytes <= MAX_IMAGE_BYTES) {
    return { uri, width, height, sizeBytes, mimeType: 'image/jpeg' };
  }

  for (const quality of IMAGE_QUALITY_STEPS) {
    const result = await ImageManipulator.manipulateAsync(
      sourceUri,
      [{ resize: { width: IMAGE_MAX_WIDTH } }],
      { compress: quality, format: ImageManipulator.SaveFormat.JPEG },
    );
    uri = result.uri;
    width = result.width;
    height = result.height;
    sizeBytes = await getFileSize(uri);
    if (sizeBytes <= MAX_IMAGE_BYTES) {
      return { uri, width, height, sizeBytes, mimeType: 'image/jpeg' };
    }
  }

  throw new ImageTooLargeError(sizeBytes);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

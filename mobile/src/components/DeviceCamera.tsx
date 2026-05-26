import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import {
  compressImageForUpload,
  formatFileSize,
  ImageTooLargeError,
} from '../lib/images';
import { MAX_IMAGE_BYTES } from '../constants/images';

type Props = {
  onCapture: (uri: string) => void | Promise<void>;
  onCancel?: () => void;
};

export function DeviceCamera({ onCapture, onCancel }: Props) {
  const cameraRef = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUri = async (uri: string) => {
    setBusy(true);
    setError(null);
    try {
      const compressed = await compressImageForUpload(uri);
      await onCapture(compressed.uri);
    } catch (e) {
      if (e instanceof ImageTooLargeError) {
        setError(
          `Photo must be under ${formatFileSize(MAX_IMAGE_BYTES)}. Move closer or reduce detail and try again.`,
        );
      } else {
        setError(e instanceof Error ? e.message : 'Failed to process photo');
      }
    } finally {
      setBusy(false);
    }
  };

  const takePicture = async () => {
    if (!cameraRef.current || busy) return;
    const photo = await cameraRef.current.takePictureAsync({
      quality: 0.9,
      skipProcessing: false,
    });
    if (photo?.uri) await handleUri(photo.uri);
  };

  const pickFromGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      await handleUri(result.assets[0].uri);
    }
  };

  if (!permission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.message}>Camera access is required to photograph devices.</Text>
        <Pressable style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Allow camera</Text>
        </Pressable>
        {onCancel ? (
          <Pressable style={styles.linkButton} onPress={onCancel}>
            <Text style={styles.linkText}>Cancel</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} facing="back" />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Text style={styles.hint}>
        Max {formatFileSize(MAX_IMAGE_BYTES)} per photo · multiple photos allowed
      </Text>
      <View style={styles.controls}>
        {onCancel ? (
          <Pressable style={styles.secondaryButton} onPress={onCancel} disabled={busy}>
            <Text style={styles.secondaryText}>Cancel</Text>
          </Pressable>
        ) : null}
        <Pressable style={styles.secondaryButton} onPress={pickFromGallery} disabled={busy}>
          <Text style={styles.secondaryText}>Gallery</Text>
        </Pressable>
        <Pressable style={styles.captureButton} onPress={takePicture} disabled={busy}>
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.captureText}>Capture</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1 },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#111',
  },
  message: { color: '#eee', textAlign: 'center', marginBottom: 16 },
  hint: {
    color: '#aaa',
    textAlign: 'center',
    fontSize: 12,
    paddingVertical: 8,
    backgroundColor: '#111',
  },
  error: { color: '#f87171', textAlign: 'center', padding: 8, backgroundColor: '#111' },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 16,
    backgroundColor: '#111',
  },
  button: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: { color: '#fff', fontWeight: '600' },
  linkButton: { marginTop: 12 },
  linkText: { color: '#93c5fd' },
  secondaryButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#444',
  },
  secondaryText: { color: '#ddd' },
  captureButton: {
    backgroundColor: '#16a34a',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 8,
    minWidth: 100,
    alignItems: 'center',
  },
  captureText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});

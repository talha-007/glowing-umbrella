import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { CameraView, useCameraPermissions } from 'expo-camera';
import {
  compressImageForUpload,
  formatFileSize,
  ImageTooLargeError,
} from '../lib/images';
import { MAX_IMAGE_BYTES } from '../constants/images';
import { getShopLogoSignedUrl, uploadShopLogo } from '../services/shopLogo';

type Props = {
  shopId: string;
  currentLogoPath?: string | null;
  onUploaded?: (logoPath: string) => void;
};

export function ShopLogoPicker({
  shopId,
  currentLogoPath,
  onUploaded,
}: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showCamera, setShowCamera] = useState(false);

  const loadPreview = async (path: string) => {
    try {
      const url = await getShopLogoSignedUrl(path);
      setLogoUrl(url);
    } catch {
      setLogoUrl(null);
    }
  };

  useEffect(() => {
    if (currentLogoPath) {
      loadPreview(currentLogoPath);
    }
  }, [currentLogoPath]);

  const processAndUpload = async (uri: string) => {
    setBusy(true);
    try {
      await compressImageForUpload(uri);
      const { logoPath } = await uploadShopLogo({ shopId, sourceUri: uri });
      await loadPreview(logoPath);
      onUploaded?.(logoPath);
      setShowCamera(false);
      Alert.alert('Logo saved', 'Your shop logo will appear on invoices.');
    } catch (e) {
      const message =
        e instanceof ImageTooLargeError
          ? `Logo must be under ${formatFileSize(MAX_IMAGE_BYTES)}.`
          : e instanceof Error
            ? e.message
            : 'Upload failed';
      Alert.alert('Error', message);
    } finally {
      setBusy(false);
    }
  };

  const pickGallery = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled && result.assets[0]?.uri) {
      await processAndUpload(result.assets[0].uri);
    }
  };

  if (showCamera) {
    if (!permission?.granted) {
      return (
        <View style={styles.box}>
          <Text style={styles.hint}>Allow camera to photograph your shop logo.</Text>
          <Pressable style={styles.btn} onPress={requestPermission}>
            <Text style={styles.btnText}>Allow camera</Text>
          </Pressable>
          <Pressable onPress={() => setShowCamera(false)}>
            <Text style={styles.link}>Cancel</Text>
          </Pressable>
        </View>
      );
    }

    return (
      <View style={styles.cameraBox}>
        <CameraView style={styles.camera} facing="back" />
        <View style={styles.cameraActions}>
          <Pressable style={styles.btnSecondary} onPress={() => setShowCamera(false)}>
            <Text>Cancel</Text>
          </Pressable>
          <Pressable
            style={styles.btn}
            disabled={busy}
            onPress={async () => {
              Alert.alert(
                'Use gallery',
                'For logos, gallery pick with square crop is recommended.',
                [
                  { text: 'Gallery', onPress: pickGallery },
                  { text: 'OK', style: 'cancel' },
                ],
              );
            }}
          >
            <Text style={styles.btnText}>{busy ? '…' : 'Pick logo'}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.box}>
      <Text style={styles.label}>Shop logo</Text>
      <Text style={styles.hint}>Max {formatFileSize(MAX_IMAGE_BYTES)} · JPEG</Text>
      {logoUrl ? (
        <Image source={{ uri: logoUrl }} style={styles.logoPreview} />
      ) : (
        <View style={[styles.logoPreview, styles.logoPlaceholder]}>
          <Text style={styles.placeholderText}>No logo</Text>
        </View>
      )}
      <View style={styles.actions}>
        <Pressable style={styles.btn} onPress={pickGallery} disabled={busy}>
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>Upload logo</Text>
          )}
        </Pressable>
        <Pressable style={styles.btnSecondary} onPress={() => setShowCamera(true)}>
          <Text>Camera</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { padding: 16, backgroundColor: '#fff', borderRadius: 12, gap: 8 },
  label: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
  hint: { fontSize: 12, color: '#64748b' },
  logoPreview: {
    width: 120,
    height: 120,
    borderRadius: 12,
    alignSelf: 'center',
    backgroundColor: '#e2e8f0',
  },
  logoPlaceholder: { justifyContent: 'center', alignItems: 'center' },
  placeholderText: { color: '#94a3b8' },
  actions: { flexDirection: 'row', gap: 8, justifyContent: 'center', marginTop: 8 },
  btn: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    minWidth: 120,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: '600' },
  btnSecondary: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  link: { color: '#2563eb', textAlign: 'center', marginTop: 8 },
  cameraBox: { height: 280, borderRadius: 12, overflow: 'hidden' },
  camera: { flex: 1 },
  cameraActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: '#f1f5f9',
  },
});

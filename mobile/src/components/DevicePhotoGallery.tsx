import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  deleteDevicePhoto,
  getDevicePhotoSignedUrl,
  listDevicePhotos,
  uploadDevicePhoto,
  type DeviceImageRow,
} from '../services/deviceImages';
import { DeviceCamera } from './DeviceCamera';
import { formatFileSize } from '../lib/images';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

type Props = {
  shopId: string;
  deviceId: string;
};

export function DevicePhotoGallery({ shopId, deviceId }: Props) {
  const [photos, setPhotos] = useState<DeviceImageRow[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await listDevicePhotos(deviceId);
      setPhotos(rows);
      const signed: Record<string, string> = {};
      await Promise.all(
        rows.map(async (row) => {
          signed[row.id] = await getDevicePhotoSignedUrl(row.storage_path);
        }),
      );
      setUrls(signed);
    } catch (e) {
      Alert.alert(
        'Error',
        e instanceof Error ? e.message : 'Could not load photos',
      );
    } finally {
      setLoading(false);
    }
  }, [deviceId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const onCapture = async (uri: string) => {
    setUploading(true);
    try {
      await uploadDevicePhoto({
        shopId,
        deviceId,
        sourceUri: uri,
        sortOrder: photos.length,
      });
      setCameraOpen(false);
      await refresh();
    } catch (e) {
      Alert.alert(
        'Upload failed',
        e instanceof Error ? e.message : 'Unknown error',
      );
    } finally {
      setUploading(false);
    }
  };

  const confirmDelete = (row: DeviceImageRow) => {
    Alert.alert('Delete photo?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteDevicePhoto(row);
            await refresh();
          } catch (e) {
            Alert.alert(
              'Error',
              e instanceof Error ? e.message : 'Delete failed',
            );
          }
        },
      },
    ]);
  };

  if (cameraOpen) {
    return (
      <DeviceCamera
        onCapture={onCapture}
        onCancel={() => !uploading && setCameraOpen(false)}
      />
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Device photos</Text>
        <Pressable
          style={styles.addButton}
          onPress={() => setCameraOpen(true)}
          disabled={uploading}
        >
          <Text style={styles.addButtonText}>
            {uploading ? 'Saving…' : '+ Take photo'}
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.loader} />
      ) : photos.length === 0 ? (
        <Text style={styles.empty}>
          No photos yet. Use the in-app camera to capture the phone, box, or IMEI label.
        </Text>
      ) : (
        <FlatList
          data={photos}
          keyExtractor={(item) => item.id}
          numColumns={3}
          columnWrapperStyle={styles.row}
          renderItem={({ item }) => (
            <Pressable
              style={styles.thumbWrap}
              onPress={() => setPreviewUrl(urls[item.id] ?? null)}
              onLongPress={() => confirmDelete(item)}
            >
              {urls[item.id] ? (
                <Image source={{ uri: urls[item.id] }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.thumbPlaceholder]} />
              )}
              <Text style={styles.sizeLabel}>{formatFileSize(item.size_bytes)}</Text>
            </Pressable>
          )}
        />
      )}

      <Modal visible={!!previewUrl} transparent animationType="fade">
        <Pressable style={styles.modalBackdrop} onPress={() => setPreviewUrl(null)}>
          {previewUrl ? (
            <Image source={{ uri: previewUrl }} style={styles.preview} resizeMode="contain" />
          ) : null}
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: { ...typography.subtitle, fontSize: 16 },
  addButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  addButtonText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  loader: { marginTop: spacing.xl },
  empty: { ...typography.caption, lineHeight: 20 },
  row: { gap: spacing.sm, marginBottom: spacing.sm },
  thumbWrap: { flex: 1, maxWidth: '33%' },
  thumb: { aspectRatio: 1, borderRadius: radius.md, backgroundColor: colors.borderLight },
  thumbPlaceholder: { backgroundColor: colors.border },
  sizeLabel: { fontSize: 10, color: colors.textMuted, marginTop: 4, textAlign: 'center' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  preview: { width: '100%', height: '80%' },
});

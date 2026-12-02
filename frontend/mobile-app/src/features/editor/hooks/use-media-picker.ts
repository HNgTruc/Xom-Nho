import * as ImagePicker from "expo-image-picker";
import { Alert, Linking } from "react-native";
import type { PickedAsset } from "../lib/picked-file";
import { EDITOR_TEXT } from "../lib/editor-text";

/**
 * Lấy ảnh, video từ máy cho form soạn bài (chốt 2026-12-02):
 * - Thư viện: chọn nhiều một lần (tối đa số chỗ còn lại), ảnh và video, theo thứ tự chọn. Không nén (`quality: 1`).
 *   iOS: ảnh HEIC đổi sang JPG (`Compatible`), video MOV đổi sang MP4 (`videoExportPreset`), vì backend chỉ nhận
 *   JPG/PNG/WebP, MP4/WebM. Bộ chọn ảnh của hệ điều hành không cần xin quyền.
 * - Máy ảnh: chỉ chụp ảnh (không quay video: iPhone quay ra MOV, không đổi sang MP4 được). Cần quyền máy ảnh;
 *   bị từ chối hẳn thì gợi ý mở Cài đặt.
 * Người dùng bấm Hủy thì trả mảng rỗng.
 */
export function useMediaPicker() {
  async function fromLibrary(limit: number): Promise<PickedAsset[]> {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images", "videos"],
      allowsMultipleSelection: true,
      selectionLimit: limit,
      orderedSelection: true,
      quality: 1,
      preferredAssetRepresentationMode:
        ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      // Không có cách khác để iOS đổi MOV sang MP4 trong Expo Go (tùy chọn bị đánh dấu cũ nhưng vẫn chạy)
      videoExportPreset: ImagePicker.VideoExportPreset.HighestQuality,
    });
    return result.canceled ? [] : result.assets;
  }

  async function fromCamera(): Promise<PickedAsset[]> {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        EDITOR_TEXT.CAMERA_DENIED_TITLE,
        EDITOR_TEXT.CAMERA_DENIED_BODY,
        permission.canAskAgain
          ? [{ text: EDITOR_TEXT.OK }]
          : [
              { text: EDITOR_TEXT.NOT_NOW, style: "cancel" },
              { text: EDITOR_TEXT.OPEN_SETTINGS, onPress: () => void Linking.openSettings() },
            ],
      );
      return [];
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 1 });
    return result.canceled ? [] : result.assets;
  }

  return { fromLibrary, fromCamera };
}

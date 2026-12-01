/**
 * File chọn trên app (React Native, Expo): không có `Blob` thật như trình duyệt, FormData của React Native nhận
 * object chỉ tới file trên máy. `uri` lấy từ `expo-image-picker` (`file://...`), `type` là MIME (`image/jpeg`).
 */
export interface NativeFile {
  uri: string;
  name: string;
  type: string;
}

/** File để tải lên: `Blob`/`File` ở web, admin; `NativeFile` ở app. */
export type UploadFile = Blob | NativeFile;

export function isNativeFile(file: UploadFile): file is NativeFile {
  return typeof (file as NativeFile).uri === "string";
}

/**
 * FormData có một trường `file` (backend đọc đúng tên này). File của app mang sẵn tên trong object nên bỏ qua
 * `filename`; React Native tự đọc file từ `uri` khi gửi.
 */
export function fileFormData(file: UploadFile, filename: string): FormData {
  const formData = new FormData();
  if (isNativeFile(file)) {
    // FormData của React Native nhận object { uri, name, type }; kiểu FormData chuẩn (DOM) không biết dạng này
    formData.append("file", file as unknown as Blob);
  } else {
    formData.append("file", file, filename);
  }
  return formData;
}

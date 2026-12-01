import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { backdropDim, glassBlur } from "@/theme";
import { useTheme } from "@/theme/use-theme";

// Ảnh biển và mây dùng chung với web, admin (MASTER 2.4)
const BACKDROP = require("@xom-nho/ui/assets/backdrop/bien-may.jpg");

/**
 * Ảnh nền phủ cả màn hình, nằm sau mọi màn (đặt một lần trong `app/_layout.tsx`). Làm mờ sẵn 6px một lần, phóng to
 * 8% để mép mờ nằm ngoài màn hình; chế độ tối giảm sáng 25%. Các tấm kính chỉ là màu trong suốt trên ảnh này, không
 * tự làm mờ lại (trừ `GlassBar`). Tắt kính ("Giảm độ trong suốt") thì là màu `background` đặc.
 */
export function AppBackdrop() {
  const { scheme, colors, translucent } = useTheme();

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}
    >
      {translucent ? (
        <>
          <Image
            source={BACKDROP}
            blurRadius={glassBlur.shell}
            contentFit="cover"
            accessible={false}
            style={styles.photo}
          />
          {scheme === "dark" ? (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: backdropDim }]} />
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  photo: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    transform: [{ scale: 1.08 }],
  },
});

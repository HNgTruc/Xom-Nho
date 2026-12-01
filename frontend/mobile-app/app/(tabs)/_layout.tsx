import { Tabs } from "expo-router/js-tabs";
import { House, Search, SquarePen, User } from "lucide-react-native";
import { FloatingTabBar } from "@/components/floating-tab-bar";
import { TabChromeProvider } from "@/components/tab-chrome";

/** Bốn tab chính (pages/mobile.md, "Điều hướng"): biểu tượng Lucide 22 + nhãn, thanh tab nổi tự vẽ. */
export default function TabsLayout() {
  return (
    <TabChromeProvider>
      <Tabs
        tabBar={(props) => <FloatingTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          // Ảnh nền nằm ở app/_layout.tsx: màn trong tab để trong suốt
          sceneStyle: { backgroundColor: "transparent" },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Trang chủ",
            tabBarIcon: ({ color, size }) => <House size={size} color={color} strokeWidth={2} />,
          }}
        />
        <Tabs.Screen
          name="tim-kiem"
          options={{
            title: "Tìm kiếm",
            tabBarIcon: ({ color, size }) => <Search size={size} color={color} strokeWidth={2} />,
          }}
        />
        <Tabs.Screen
          name="viet-bai"
          options={{
            title: "Viết",
            tabBarIcon: ({ color, size }) => (
              <SquarePen size={size} color={color} strokeWidth={2} />
            ),
          }}
        />
        <Tabs.Screen
          name="ca-nhan"
          options={{
            title: "Cá nhân",
            tabBarIcon: ({ color, size }) => <User size={size} color={color} strokeWidth={2} />,
          }}
        />
      </Tabs>
    </TabChromeProvider>
  );
}

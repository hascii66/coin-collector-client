import type { ExpoConfig } from "expo/config";

const baseUrl = process.env.EXPO_PUBLIC_BASE_URL || "";

const config: ExpoConfig = {
  name: "CoinCollector",
  slug: "coin-collector-client",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  plugins: [
    "@react-native-community/datetimepicker",
    "expo-secure-store",
    [
      "expo-local-authentication",
      {
        faceIDPermission: "Allow CoinCollector to unlock with Face ID.",
      },
    ],
  ],
  ios: {
    supportsTablet: true,
  },
  android: {
    adaptiveIcon: {
      backgroundColor: "#18181B",
      foregroundImage: "./assets/android-icon-foreground.png",
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    bundler: "metro",
    output: "single",
    favicon: "./assets/favicon.png",
    name: "CoinCollector",
    shortName: "CoinCollector",
    display: "standalone",
    themeColor: "#85CCD1",
    backgroundColor: "#F5F5F7",
    splash: {
      image: "./assets/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#F5F5F7",
    },
  },
  experiments: {
    baseUrl,
  },
};

export default config;

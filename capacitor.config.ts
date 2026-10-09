import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.yaqoot.restaurant',
  appName: 'ياقوت',
  webDir: 'dist',
  // Required for Android to allow mixed content (loading Tailwind CDN, fonts, Unsplash images).
  server: {
    androidScheme: 'https',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
    captureInput: true,
  },
};

export default config;

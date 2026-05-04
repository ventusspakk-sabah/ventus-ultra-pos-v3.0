import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ventusultra.pos',
  appName: 'Ventus Ultra POS',
  webDir: 'dist',
  android: {
    allowMixedContent: true
  }
};

export default config;

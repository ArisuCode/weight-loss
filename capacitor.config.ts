import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nizamfit.app',
  appName: 'NizamFit',
  webDir: 'dist',
  backgroundColor: '#090D14',
  android: {
    backgroundColor: '#090D14',
    allowMixedContent: false,
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#090D14',
      overlaysWebView: false,
    },
    LocalNotifications: {
      iconColor: '#10B981',
      smallIcon: 'ic_stat_icon_config_sample',
    },
  },
};

export default config;

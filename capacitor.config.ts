import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.bhaktiananda.guruwisdom',
  appName: 'Guru Wisdom Gallery',
  webDir: 'web',
  server: {
    allowNavigation: ['guru-wisdom-gallery.lovable.app']
  }
};

export default config;

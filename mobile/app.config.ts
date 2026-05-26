import { config } from 'dotenv';
import { resolve } from 'path';
import type { ExpoConfig } from 'expo/config';

// Load repo-root .env so you maintain one file (mobile/ + scripts/)
config({ path: resolve(__dirname, '../.env') });

import appJson from './app.json';

export default (): ExpoConfig => ({
  ...(appJson.expo as ExpoConfig),
});

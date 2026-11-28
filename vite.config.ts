// Общие настройки Vite (vitest, vite-node в tools/): пакеты @gsrjs/* берутся из исходников (условие "gsr-source").
import { defaultClientConditions, defaultServerConditions, defineConfig } from 'vite';

export const GSR_SOURCE = 'gsr-source';

export default defineConfig({
  resolve: { conditions: [GSR_SOURCE, ...defaultClientConditions] },
  ssr: { resolve: { conditions: [GSR_SOURCE, ...defaultServerConditions], externalConditions: [GSR_SOURCE] } },
});

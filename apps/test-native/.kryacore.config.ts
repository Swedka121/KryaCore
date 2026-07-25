import { defineConfig } from '@kryacore/core';
import { DomainPlugin } from '@kryacore/domain';

export default defineConfig({
  baseUrl: './',
  plugins: [new DomainPlugin({ enabled: true })],
  core: {
    cache: true,
  },
});

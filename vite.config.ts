import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const pkgRoot = path.resolve(__dirname, 'src/packages/fastgeneralchemistry');

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build' as const,
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    worker: {
      format: 'es' as const,
    },
    resolve: {
      alias: {
        'fastgeneralchemistry/ir': path.resolve(pkgRoot, 'ir/index.ts'),
        'fastgeneralchemistry/svg': path.resolve(pkgRoot, 'drivers/svg/index.ts'),
        'fastgeneralchemistry/canvas': path.resolve(pkgRoot, 'drivers/canvas/index.ts'),
        'fastgeneralchemistry/themes': path.resolve(pkgRoot, 'themes/index.ts'),
        'fastgeneralchemistry/errors': path.resolve(pkgRoot, 'errors/index.ts'),
        'fastgeneralchemistry/serialization': path.resolve(pkgRoot, 'serialization/index.ts'),
        'fastgeneralchemistry/types': path.resolve(pkgRoot, 'types/index.ts'),
        'fastgeneralchemistry': path.resolve(pkgRoot, 'index.ts'),
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

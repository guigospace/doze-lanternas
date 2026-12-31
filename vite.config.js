import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  resolve: { dedupe: ['three', 'guigo-voxel-engine', 'guigo-voxel-rig'] },
  optimizeDeps: { include: ['three', 'guigo-voxel-engine', 'guigo-voxel-engine/objects', 'guigo-voxel-engine/colors', 'guigo-voxel-rig', 'guigo-voxel-rig/lod', 'guigo-voxel-character-creator', 'guigo-voxel-creature-creator', 'guigo-voxel-world-creator'] },
  build: { target: 'es2022', chunkSizeWarningLimit: 2500 },
});

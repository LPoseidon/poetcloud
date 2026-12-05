import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          react: ['react', 'react-dom'],
          textbook: [
            './src/poetry/curriculumLower.ts',
            './src/poetry/curriculumMiddle.ts',
            './src/poetry/curriculumUpper.ts',
            './src/poetry/juniorBooks.ts',
            './src/poetry/juniorUpperYears.ts',
            './src/poetry/juniorNine.ts',
            './src/poetry/juniorProse.ts',
            './src/poetry/seniorRequired.ts',
            './src/poetry/seniorElective.ts',
            './src/poetry/secondarySupplements.ts',
          ],
        },
      },
    },
  },
})

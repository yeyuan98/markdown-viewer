import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '..', ['VITE_', 'PORT_'])
  return {
    plugins: [vue()],
    envDir: '..',
    server: {
      port: parseInt(env.PORT_FRONTEND || '5173', 10),
    },
  }
})

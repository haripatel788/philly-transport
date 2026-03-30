import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { rideApisPlugin } from './vite-plugin-ride-apis.ts'

const septaProxy = {
  '/septa-api': {
    target: 'https://www3.septa.org',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/septa-api/, ''),
  },
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), rideApisPlugin(env)],
    server: {
      proxy: septaProxy,
    },
    preview: {
      proxy: septaProxy,
    },
  }
})

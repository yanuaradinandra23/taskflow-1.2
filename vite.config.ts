import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  // @ts-ignore
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react()],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: false, // Disable sourcemap in production for security
    },
    // Define process.env global variables to be replaced during build
    define: {
      'process.env.API_KEY': JSON.stringify(env.API_KEY || ""),
      // Inject the API URL explicitly if provided, otherwise default to relative path (for proxy)
      'import.meta.env.VITE_API_URL': JSON.stringify(env.VITE_API_URL || '/api')
    },
    server: {
      host: true, // Listen on all addresses (0.0.0.0)
      strictPort: true,
      port: 5173, 
      hmr: {
        clientPort: 5173, 
      },
      proxy: {
        '/api': {
          target: 'http://localhost:5000', 
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
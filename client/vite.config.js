import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    base: process.env.GITHUB_PAGES ? '/panel/' : '/',
    server: {
        port: 5173,
        host: '0.0.0.0',
        proxy: {
            '/uploads': {
                target: 'http://localhost:5000',
                changeOrigin: true
            }
        }
    }
});

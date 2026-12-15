export default {
  server: { proxy: { "/api": "http://localhost:3000" } },
  build: {
    rollupOptions: { output: { inlineDynamicImports: true } },
    assetsInlineLimit: 500000,
  },
};

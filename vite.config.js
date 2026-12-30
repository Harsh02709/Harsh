import {defineConfig} from 'vite'
export default defineConfig({
  base:'./',
  server:{allowedHosts:['.chatgpt-team.site','.chatgpt.com']},
  build:{rollupOptions:{output:{manualChunks(id){
    if(id.includes('three/build/three.core'))return 'three-core'
    if(id.includes('three/examples/'))return 'model-loader'
    if(id.includes('node_modules/three/'))return 'three-renderer'
  }}}}
})

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { execFileSync } from 'node:child_process'
const revision=process.env.FIELDSCOPE_BUILD_ID??execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
export default defineConfig({
  base:process.env.FIELDSCOPE_BASE??'/',
  build:{rollupOptions:{input:{main:'index.html',planner:'planner.html'}}},
  define:{__FIELDSCOPE_REVISION__:JSON.stringify(revision),__FIELDSCOPE_HOSTED__:process.env.FIELDSCOPE_HOSTED==='true'},
  plugins:[react(),{
    name:'fieldscope-version',
    generateBundle(){this.emitFile({type:'asset',fileName:'version.json',source:JSON.stringify({revision})});},
  }],
})

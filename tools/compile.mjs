import {readFile,writeFile} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
const flags=['--target=wasm32','-std=c++17','-fno-exceptions','-fno-rtti','-nostdlib','-O3',
  '-Wl,--no-entry','-Wl,--export=tunnelMap','-Wl,--export=lens','-Wl,--export=traverse','-Wl,--export=terrain','-Wl,--export=terrainBand','-Wl,--export=approach','-Wl,--export=sector','-Wl,--strip-all']
const output='public/sky.wasm'
if(process.env.YOWASP) {
  const {runClang} = await import(process.env.YOWASP)
  const result=await runClang(['clang++',...flags,'sky.cpp','-o','sky.wasm'],
    {'sky.cpp':await readFile('engine/sky.cpp','utf8'),'transit.h':await readFile('engine/transit.h','utf8')})
  await writeFile(output,result['sky.wasm'])
} else {
  const cmd=spawnSync('clang++',[...flags,'engine/sky.cpp','-o',output],{stdio:'inherit'})
  if(cmd.error)throw cmd.error
  if(cmd.status)process.exit(cmd.status)
}
const {instance}=await WebAssembly.instantiate(await readFile(output))
if(!instance.exports.terrain(1,64)) throw Error('Invalid terrain buffer')

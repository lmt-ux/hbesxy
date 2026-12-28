const path=require('node:path');
const {spawnSync}=require('node:child_process');
const light=process.argv.includes('--light');
const env={...process.env,HBESXY_LIGHT:light?'1':'0'};
const cache=path.join(__dirname,'runtime-mirror');
if(require('node:fs').existsSync(path.join(cache,'electron-v45.8.2-win32-x64.zip')))env.HBESXY_ELECTRON_ZIP_DIR=cache;
function run(cli,args){
 const r=spawnSync(process.execPath,[path.join(__dirname,cli),...args],{cwd:__dirname,stdio:'inherit',env});
 if(r.error)throw r.error;if(r.status!==0)process.exit(r.status??1);
}
run('build-web.cjs',[]);
if(light)run('build-light.cjs',[]);
const forge='node_modules/@electron-forge/cli/dist/electron-forge.js';
run(forge,['package','--platform=win32','--arch=x64']);
run(forge,['make','--from-package','--platform=win32','--arch=x64','--targets','@electron-forge/maker-zip']);
if(light)run('build-light-installer-v3.cjs',[]);
else run('build-full-installer.cjs',[]);

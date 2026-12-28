const fs = require('node:fs');
const path = require('node:path');
const from=path.join(__dirname,'renderer'), to=path.join(__dirname,'renderer-light');
if(!fs.existsSync(path.join(from,'index.html')))throw Error('Build full renderer first');
if(path.dirname(to)!==__dirname || path.basename(to)!=='renderer-light')throw Error('Invalid light staging directory');
if(fs.existsSync(to))fs.rmSync(to,{recursive:true,force:true});
const excluded=path.join(from,'assets','pbr'), keep=path.join(excluded,'pebble_ground','diffuse.jpg');
fs.cpSync(from,to,{recursive:true,filter:source=>{
  if(source===excluded || source===path.dirname(keep) || source===keep)return true;
  if(source.startsWith(excluded+path.sep))return false;
  return true;
}});
console.log('Lightweight renderer staged with all original assets except ultra-only PBR originals; direct pebble diffuse retained.');

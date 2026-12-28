const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {spawnSync}=require('node:child_process');
(async()=>{
 const version=require('./package.json').version;
 const payload=path.join(__dirname,'out-light','make','zip','win32','x64','HBESXY Campus Light-win32-x64-'+version+'.zip');
 const hash=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(payload))hash.update(chunk);const expected=hash.digest('hex');
 const qa=path.join(__dirname,'qa');fs.mkdirSync(qa,{recursive:true});
 const generated=path.join(qa,'light-installer-v3-generated.cs'),stub=path.join(qa,'light-setup-v3-stub.exe');
 const template=fs.readFileSync(path.join(__dirname,'light-installer-v3.cs'),'utf8').replace(/const string Expected = "[a-f0-9]+";/,'const string Expected = "'+expected+'";');
 fs.writeFileSync(generated,template,'utf8');
 const csc=path.join(process.env.WINDIR,'Microsoft.NET','Framework64','v4.0.30319','csc.exe');
 const r=spawnSync(csc,['/nologo','/target:winexe','/platform:x64','/optimize+','/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll','/reference:System.IO.Compression.dll','/reference:System.IO.Compression.FileSystem.dll','/reference:Microsoft.CSharp.dll','/out:'+stub,generated],{stdio:'inherit'});
 if(r.error)throw r.error;if(r.status!==0)process.exit(r.status??1);
 const release=path.join(__dirname,'out-light','reliable-install');fs.mkdirSync(release,{recursive:true});
 const dest=path.join(release,'HBESXY-Campus-Light-Setup-v3-x64.exe'), temp=dest+'.tmp-'+process.pid;
 fs.copyFileSync(stub,temp);
 const fd=fs.openSync(temp,'a');const start=fs.statSync(stub).size, length=fs.statSync(payload).size;
 try{
  for await(const chunk of fs.createReadStream(payload))fs.writeSync(fd,chunk);
  const footer=Buffer.alloc(24);footer.write('HBESXYL3',0,'ascii');footer.writeBigInt64LE(BigInt(start),8);footer.writeBigInt64LE(BigInt(length),16);fs.writeSync(fd,footer);
 }finally{fs.closeSync(fd);}
 fs.renameSync(temp,dest);console.log(dest,fs.statSync(dest).size);
})().catch(e=>{console.error(e);process.exit(1)});

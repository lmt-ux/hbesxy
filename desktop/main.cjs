'use strict';
const { app, BrowserWindow, session } = require('electron');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { pipeline } = require('node:stream/promises');
const light = app.isPackaged && fs.existsSync(path.join(process.resourcesPath,'renderer-light','index.html'));
if(light) {
  app.setName('HBESXY Campus Light');
  app.setPath('userData',path.join(app.getPath('appData'),'HBESXY Campus Light'));
}
const QA = app.isPackaged && process.env.HBESXY_QA_DIR;
if (QA) app.setPath('userData', path.join(QA, 'profile'));
const squirrelEvent = process.argv.some(x => /^--squirrel-(install|updated|uninstall|obsolete|firstrun)$/.test(x) && x !== '--squirrel-firstrun');
if (squirrelEvent) {
  const flag = process.argv.find(x => /^--squirrel-(install|updated|uninstall)$/.test(x));
  const update = path.resolve(path.dirname(process.execPath), '..', 'Update.exe');
  if (flag && fs.existsSync(update)) {
    try { require('node:child_process').spawnSync(update,[flag==='--squirrel-uninstall'?'--removeShortcut':'--createShortcut',path.basename(process.execPath)],{windowsHide:true,timeout:30000}); } catch {}
  }
  app.quit();
} else {
  let server, origin, win;
  const mime = {
    '.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8',
    '.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp',
    '.avif':'image/avif','.svg':'image/svg+xml','.ico':'image/x-icon','.wasm':'application/wasm',
    '.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf',
    '.glb':'model/gltf-binary','.gltf':'model/gltf+json','.ktx2':'image/ktx2','.mp4':'video/mp4'
  };
  const root = app.isPackaged ? path.join(process.resourcesPath,light?'renderer-light':'renderer') : path.join(__dirname,'renderer');
  const fail = (res,status) => {res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8'});res.end(String(status));};
  function resolveFile(raw, host) {
    if (!raw.startsWith('/') || raw.startsWith('//')) throw Error('Invalid path');
    const url = new URL(raw,origin);
    if(url.origin!==origin || host!==new URL(origin).host) throw Error('Invalid origin');
    const name = decodeURIComponent(url.pathname);
    if(/[\\:\x00-\x1f]/.test(name)) throw Error('Invalid path');
    const full = path.resolve(root,'.'+(name==='/'?'/index.html':name));
    const rel = path.relative(root,full);
    if(rel.startsWith('..') || path.isAbsolute(rel)) throw Error('Outside root');
    return full;
  }
  async function localServer() {
    server=http.createServer(async(req,res)=>{
      try {
        if(req.method!=='GET'&&req.method!=='HEAD') return fail(res,405);
        const file=resolveFile(req.url||'',req.headers.host);
        if(light && path.basename(file)==='index.html'){
          const u=new URL(req.url,origin);
          if(u.searchParams.get('preset')==='ultra') {
            u.searchParams.delete('preset');
            res.writeHead(302,{Location:u.pathname+u.search});return res.end();
          }
        }
        const real=await fs.promises.realpath(file);
        const relative=path.relative(root,real);
        if(relative.startsWith('..')||path.isAbsolute(relative)) return fail(res,403);
        const stat=await fs.promises.stat(real); if(!stat.isFile())return fail(res,404);
        let start=0,end=stat.size-1;
        const headers={'Content-Type':mime[path.extname(real).toLowerCase()]||'application/octet-stream','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'};
        if(req.headers.range){
          const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
          if(!m||(!m[1]&&!m[2])){res.writeHead(416,{'Content-Range':'bytes */'+stat.size});return res.end();}
          if(!m[1]) start=Math.max(0,stat.size-Number(m[2])); else {start=Number(m[1]);if(m[2])end=Math.min(end,Number(m[2]));}
          if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=stat.size){res.writeHead(416,{'Content-Range':'bytes */'+stat.size});return res.end();}
          headers['Content-Range']='bytes '+start+'-'+end+'/'+stat.size;
        }
        headers['Content-Length']=Math.max(0,end-start+1);
        res.writeHead(req.headers.range?206:200,headers);
        if(req.method==='HEAD'||stat.size===0)return res.end();
        await pipeline(fs.createReadStream(real,{start,end}),res);
      } catch { if(!res.headersSent)fail(res,404);else res.destroy(); }
    });
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
    origin='http://127.0.0.1:'+server.address().port;
  }
  const allowed = url => {try{return new URL(url).origin===origin;}catch{return false;}};
  async function createWindow(){
    win=new BrowserWindow({
      width:1440,height:900,minWidth:850,minHeight:580,autoHideMenuBar:true,show:!QA,
      title:light?'湖北恩施学院 · 3D 数字校园（轻量版）':'湖北恩施学院 · 3D 数字校园',backgroundColor:'#637d91',
      webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true,backgroundThrottling:false}
    });
    const contents=win.webContents;
    contents.setWindowOpenHandler(()=>({action:'deny'}));
    contents.on('will-navigate',(event,url)=>{if(!allowed(url))event.preventDefault()});
    const errors=[], requests=[], blocked=[];
    const localPermission = (permission, url) => (permission==='pointerLock'||permission==='fullscreen')&&allowed(url);
    contents.session.setPermissionRequestHandler((_contents,permission,callback,details)=>callback(localPermission(permission,details.requestingUrl||_contents.getURL())));
    contents.session.setPermissionCheckHandler((_contents,permission,requestingOrigin)=>localPermission(permission,requestingOrigin));
    contents.session.webRequest.onBeforeRequest((details,callback)=>{
      const permitted=allowed(details.url)||details.url.startsWith('blob:')||details.url.startsWith('data:');
      if(!permitted&&QA)blocked.push(details.url);
      callback({cancel:!permitted});
    });
    if(QA){
      contents.session.webRequest.onCompleted(details=>{if(allowed(details.url)) requests.push({url:details.url.slice(origin.length),status:details.statusCode});});
      contents.session.webRequest.onErrorOccurred(details=>{if(allowed(details.url)) errors.push(details.error+' '+details.url.slice(origin.length));});
      contents.on('console-message',(_event, info)=>{ if(info?.level==='error')errors.push(info.message); });
      contents.on('render-process-gone',(_event,details)=>{errors.push('Renderer gone: '+details.reason);});
    }
    await win.loadURL(origin+'/' +(QA?'?avenueView=grove&time=day':''));
    if(QA){
      const report={ready:false,errors,blocked,requests};
      try{
        for(let attempt=0;attempt<120;attempt++){
          const state=await contents.executeJavaScript(`(()=>({canvas:!!document.querySelector('canvas[data-engine]'), ready:!!document.querySelector('canvas[data-engine]')&&!document.querySelector('.arrival'),text:document.body.innerText.slice(0,250)}))()`);
          report.state=state;
          if(state.ready){report.ready=true;break;}
          await new Promise(r=>setTimeout(r,1000));
        }
        if(report.ready){
          await new Promise(r=>setTimeout(r,1800));
          await fs.promises.writeFile(path.join(QA,'campus.png'),(await win.capturePage()).toPNG());
          report.navigation=await contents.executeJavaScript(`(()=>{const k=[...document.querySelectorAll('button')].map(b=>b.getAttribute('aria-label')||b.textContent).filter(Boolean);return {buttons:k.slice(0,40),webgl:!!document.querySelector('canvas[data-engine]')}})()`);
          contents.sendInputEvent({type:'keyDown',keyCode:'TAB'}); contents.sendInputEvent({type:'keyUp',keyCode:'TAB'});
          await new Promise(r=>setTimeout(r,600));
          report.menu=await contents.executeJavaScript('document.body.innerText.slice(0,700)');
        }
      }catch(err){errors.push(String(err));}
      finally{
        await fs.promises.writeFile(path.join(QA,'report.json'),JSON.stringify(report,null,2));
        app.exit(report.ready&&!errors.length&&!blocked.length?0:1);
      }
    }
  }
  if(!app.requestSingleInstanceLock()) app.quit();
  else {
    app.on('second-instance',()=>{if(win){if(win.isMinimized())win.restore();win.focus();}});
    app.whenReady().then(async()=>{await localServer();await createWindow();}).catch(error=>{if(QA){fs.writeFileSync(path.join(QA,'startup-error.txt'),String(error));app.exit(1);}else{require('electron').dialog.showErrorBox('无法启动校园漫游',String(error));app.quit();}});
    app.on('window-all-closed',()=>app.quit());
    app.on('before-quit',()=>server?.close());
  }
}

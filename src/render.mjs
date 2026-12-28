// node src/render.mjs still <page> 0.5,3,.. <klasor> | seg <page> a b out.mp4 | check <page>
import {chromium} from 'playwright-core';import {spawn} from 'child_process';import fs from 'fs';import path from 'path';
const[,,mode,page,a,b,c]=process.argv;
const exe=process.env.CHROME||['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].find(p=>fs.existsSync(p));
const br=await chromium.launch({executablePath:exe,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox']});
const pg=await br.newPage();pg.on('console',m=>{if(m.type()==='error')console.log('ERR',m.text());});pg.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1);});
await pg.goto('file://'+path.resolve(page));await pg.waitForFunction('window.READY',{timeout:180000});
if(mode==='check'){const n=await pg.evaluate('window.PUZZLE.moves.length'),o=[];for(let k=0;k<n;k++)o.push(await pg.evaluate(k=>window.boardAt(k),k));console.log('BOARDS '+JSON.stringify(o));}
else if(mode==='still'){for(const t of a.split(',')){const s=Date.now();fs.writeFileSync(`${b}/s_${t}.jpg`,Buffer.from(await pg.evaluate(t=>window.frame(t),+t),'base64'));console.log(t,Date.now()-s,'ms');}}
else{const tmp=c.replace('.mp4','.tmp.mp4');const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g','30','-threads','1',tmp],{stdio:['pipe','inherit','inherit']});
 for(let i=+a;i<+b;i++){const j=Buffer.from(await pg.evaluate(t=>window.frame(t),i/30),'base64');if(!ff.stdin.write(j))await new Promise(r=>ff.stdin.once('drain',r));if((i-a)%60==0)console.log('kare',i,'/',b);}
 ff.stdin.end();const code=await new Promise(r=>ff.on('close',r));if(code)process.exit(code);fs.renameSync(tmp,c);}
await br.close();

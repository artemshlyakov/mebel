// Windows launcher: wait for THIS checkout's server, never open an old listener.
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('.',import.meta.url))
const base=3210, last=3229
let child, stopping=false
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>{stopping=true;child?.kill()})
async function run(port){
  return new Promise(resolve=>{
    let ready=false,busy=false
    const env={...process.env,NODE_ENV:'development',HOST:'127.0.0.1',PORT:String(port)}
    delete env.ADMIN_PASSWORD;delete env.DATA_DIR;delete env.SITE_URL
    const server=spawn(process.execPath,['server.mjs'],{cwd:root,env,stdio:['inherit','pipe','pipe']});child=server
    let stdout='',stderr=''
    server.stdout.setEncoding('utf8');server.stderr.setEncoding('utf8')
    server.stdout.on('data',chunk=>{
      process.stdout.write(chunk);stdout=(stdout+chunk).slice(-4096)
      const address='http://127.0.0.1:'+port
      if(ready||!stdout.includes(address))return
      ready=true
      console.log('\nМагазин: '+address+'/\nПанель управления: '+address+'/admin\nОставьте это окно открытым. Для остановки нажмите Ctrl+C.')
      if(process.platform==='win32'){
        const browser=spawn('rundll32.exe',['url.dll,FileProtocolHandler',address+'/'],{detached:true,stdio:'ignore',windowsHide:true})
        browser.on('error',()=>console.log('Откройте ссылку магазина в браузере.'));browser.unref()
      }
    })
    server.stderr.on('data',chunk=>{stderr=(stderr+chunk).slice(-8192);if(ready)process.stderr.write(chunk)})
    server.on('error',error=>{console.error(error.message);resolve('fail')})
    server.on('exit',code=>{busy=!ready&&stderr.includes('EADDRINUSE');if(!ready&&!busy&&stderr)process.stderr.write(stderr);resolve(stopping||ready&&code===0?'done':busy?'busy':'fail')})
  })
}
for(let port=base;port<=last;port++){
  const result=await run(port)
  if(result==='done')break
  if(result!=='busy'){process.exitCode=1;break}
  if(port===last){console.error('Не найден свободный локальный порт 3210–3229. Закройте один из старых тестовых серверов.');process.exitCode=1}
}


import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {dirname, extname, join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {GameError} from './store.mjs'
import {writeTurn} from './story.mjs'

const root = dirname(fileURLToPath(new URL('../index.html',import.meta.url)))
const publicFiles = /^(?:index\.html|(?:stories|summoner|classics|fantasy|season|scenes|episodes|dialogues|talk|voices|chat|roster|rescue(?:-leads)?|ai|app)\.js|assets\/[\w-]+\.webp)$/
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp'}
async function readJSON(req) {
 const chunks = []
 let bytes = 0
 for await (const chunk of req) {
  bytes += chunk.length
  if (bytes > 4096) throw new GameError(413,'메시지가 너무 길어요.')
  chunks.push(chunk)
 }
 try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) }
 catch { throw new GameError(400,'입력 형식을 확인해 주세요.') }
}
function json(res,status,payload) {
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
 res.end(JSON.stringify(payload))
}
const publicTurn = ({memory,playerName,companions,stationSignal,summonFocus,summonOffer,...turn}) => turn
const requestPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const apiMethods = new Map([['/lumen/api/story','GET'],['/lumen/api/turn','POST']])

export function createApp({store,config,webOrigin='',generate=writeTurn}) {
 if(webOrigin){
  let address
  try{address=new URL(webOrigin)}catch{}
  if(address?.protocol!=='https:'||address.origin!==webOrigin)throw new Error('LUMEN_WEB_ORIGIN must be an HTTPS origin without a path or trailing slash.')
 }
 return createServer(async (req,res) => {
  try {
   const url = new URL(req.url,'http://localhost')
   if (url.pathname.startsWith('/lumen/api/')) {
    const allowedOrigin=!!webOrigin&&req.headers.origin===webOrigin
    if(webOrigin)res.setHeader('Vary','Origin')
    if(allowedOrigin)res.setHeader('Access-Control-Allow-Origin',webOrigin)
    if (!config) throw new GameError(503,'AI 응답 서버가 준비 중이에요.')
    if(req.method==='OPTIONS'){
     if(!allowedOrigin)throw new GameError(403,'연결이 허용되지 않은 사이트예요.')
     const method=apiMethods.get(url.pathname)
     if(!method)throw new GameError(404,'페이지를 찾을 수 없어요.')
     if(req.headers['access-control-request-method']!==method)throw new GameError(405,'요청 형식을 확인해 주세요.')
     res.writeHead(204,{
      'Access-Control-Allow-Methods':method,
      'Access-Control-Allow-Headers':'Authorization, Content-Type',
      'Access-Control-Max-Age':'600'
     }).end()
     return
    }
    const playerAccount = store.account(req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1])
    if (req.method === 'GET' && url.pathname === '/lumen/api/story') {
     const before = Number(url.searchParams.get('before') || Number.MAX_SAFE_INTEGER)
     if (!Number.isSafeInteger(before) || before < 1) throw new GameError(400,'대화 위치를 확인해 주세요.')
     const turns = store.latest(playerAccount.id,31,before)
     return json(res,200,{credits:playerAccount.credits,hasEarlier:turns.length>30,turns:turns.slice(-30).map(publicTurn)})
    }
    if (req.method === 'POST' && url.pathname === '/lumen/api/turn') {
     if (!(req.headers['content-type']||'').startsWith('application/json')) throw new GameError(415,'JSON 요청이 필요해요.')
     const body = await readJSON(req)
     const player = typeof body?.player === 'string' ? body.player.trim() : ''
     const nonce = body?.nonce
     if (!player || player.length > 500 || typeof nonce !== 'string' || !requestPattern.test(nonce)) throw new GameError(400,'대사는 500자 이내로 입력해 주세요.')
     const pending = store.reserve(playerAccount.id,nonce,player)
     if (pending.completed) return json(res,200,{turn:publicTurn(pending.completed),credits:pending.credits})
     try {
      const history = store.latest(playerAccount.id,8,Number.MAX_SAFE_INTEGER)
      const response = await generate(config,history,player)
      const result = store.complete(playerAccount.id,pending.lease,nonce,player,response)
      return json(res,200,{turn:publicTurn(result.completed),credits:result.credits})
     } catch (error) {
      if (error instanceof GameError) throw error
      // Do not return API keys, model payloads or upstream messages to the client.
      throw new GameError(502,'응답을 받지 못했어요. 크레딧은 차감되지 않았어요.')
     } finally {
      store.release(playerAccount.id,pending.lease)
     }
    }
    throw new GameError(404,'페이지를 찾지 못했어요.')
   }
   if (req.method !== 'GET' && req.method !== 'HEAD') throw new GameError(405,'지원하지 않는 요청이에요.')
   if (url.pathname === '/' || url.pathname === '/lumen') {
    res.writeHead(302,{Location:'/lumen/'})
    return res.end()
   }
   const file = url.pathname === '/lumen/' ? 'index.html' : url.pathname.replace(/^\/lumen\//,'')
   if (!url.pathname.startsWith('/lumen/') || !publicFiles.test(file)) throw new GameError(404,'페이지를 찾지 못했어요.')
   const data = await readFile(join(root,file))
   const content = file === 'index.html' && config
    ? data.toString().replace('</title>','</title>\n<meta name="lumen-ai" content="available">') : data
   res.writeHead(200,{
    'Content-Type':mime[extname(file)],
    'Cache-Control':file.endsWith('.webp')?'public, max-age=86400':'no-cache',
    'X-Content-Type-Options':'nosniff',
    'Referrer-Policy':'same-origin',
   })
   return req.method === 'HEAD' ? res.end() : res.end(content)
  } catch (error) {
   if (res.destroyed || res.headersSent) return
   const status = error.status || (error.code === 'ENOENT' ? 404 : 500)
   json(res,status,{error:status===500?'서버 요청을 처리하지 못했어요.':error.message})
  }
 })
}

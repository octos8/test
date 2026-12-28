import {mkdirSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createStore} from './store.mjs'
import {modelConfig} from './story.mjs'
import {createApp} from './http.mjs'

process.umask(0o077)
const defaultDatabase = fileURLToPath(new URL('../.lumen-data/credits.sqlite',import.meta.url))
const path = resolve(process.env.LUMEN_DB || defaultDatabase)
mkdirSync(dirname(path),{recursive:true,mode:0o700})
const store = createStore(path)
const [command,count] = process.argv.slice(2)
if (command === 'issue' || command === 'top-up') {
 const amount = Number(count)
 if (!Number.isSafeInteger(amount) || amount < 1 || amount > 100_000) {
  console.error('Enter a credit amount from 1 to 100000.')
  process.exitCode = 1
 } else {
  try {
   if (command === 'issue') console.log(store.issue(amount))
   else {
    // Read the private play code from stdin so it does not appear in shell history.
    let code = ''
    for await (const chunk of process.stdin) code += chunk
    console.log('Credits:',store.addCredits(code.trim(),amount))
   }
  } catch (error) {
   console.error(error.message)
   process.exitCode = 1
  }
 }
 store.close()
} else if (!command) {
 if(process.env.LUMEN_TRIAL_CODE_HASH)store.seedTrialCode(process.env.LUMEN_TRIAL_CODE_HASH)
 const config = modelConfig()
 const port = Number(process.env.PORT || 8787)
 const host = process.env.LUMEN_HOST || '127.0.0.1'
 createApp({store,config,webOrigin:process.env.LUMEN_WEB_ORIGIN}).listen(port,host,()=>{
  console.log('Lumen listening at http://'+host+':'+port+'/lumen/')
  if (!config) console.log('AI provider not configured. Set LUMEN_MODEL_URL or OPENAI_API_KEY.');
 })
} else {
 console.error('Use index.mjs, index.mjs issue NUMBER, or index.mjs top-up NUMBER.')
 process.exitCode = 1
 store.close()
}

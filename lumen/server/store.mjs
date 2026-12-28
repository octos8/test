import {createHash, randomBytes, randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'

const digest = code => createHash('sha256').update(code).digest('hex')
const leaseMs = 150_000

export class GameError extends Error {
 constructor(status, message) {
  super(message)
  this.status = status
 }
}

export function createStore(path) {
 const db = new DatabaseSync(path)
 db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  PRAGMA busy_timeout = 3000;
  CREATE TABLE IF NOT EXISTS accounts (
   id TEXT PRIMARY KEY,
   code_hash TEXT NOT NULL UNIQUE,
   credits INTEGER NOT NULL CHECK (credits >= 0),
   lease TEXT,
   lease_until INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS turns (
   account_id TEXT NOT NULL REFERENCES accounts(id),
   seq INTEGER NOT NULL,
   request_id TEXT NOT NULL,
   player TEXT NOT NULL,
   response TEXT NOT NULL,
   PRIMARY KEY (account_id, seq),
   UNIQUE (account_id, request_id)
  );
 `)
 function transaction(fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
   const value = fn()
   db.exec('COMMIT')
   return value
  } catch (error) {
   db.exec('ROLLBACK')
   throw error
  }
 }
 function issue(credits) {
  const code = randomBytes(24).toString('base64url')
  db.prepare('INSERT INTO accounts (id,code_hash,credits) VALUES (?,?,?)').run(randomUUID(),digest(code),credits)
  return code
 }
 function seedTrialCode(hash) {
  if(!/^[a-f0-9]{64}$/.test(hash))throw new Error('LUMEN_TRIAL_CODE_HASH must be a lowercase SHA-256 digest.')
  db.prepare('INSERT INTO accounts (id,code_hash,credits) VALUES (?,?,20) ON CONFLICT(code_hash) DO NOTHING')
   .run(randomUUID(),hash)
 }
 function account(code) {
  if (typeof code !== 'string' || !/^[A-Za-z0-9_-]{32}$/.test(code)) throw new GameError(401,'유효한 플레이 코드가 필요해요.')
  const found = db.prepare('SELECT * FROM accounts WHERE code_hash = ?').get(digest(code))
  if (!found) throw new GameError(401,'플레이 코드를 확인해 주세요.')
  return found
 }
 function addCredits(code,amount) {
  const {id} = account(code)
  db.prepare('UPDATE accounts SET credits = credits + ? WHERE id = ?').run(amount,id)
  return db.prepare('SELECT credits FROM accounts WHERE id = ?').get(id).credits
 }
 function latest(id,limit,before) {
  return db.prepare('SELECT seq,player,response FROM turns WHERE account_id = ? AND seq < ? ORDER BY seq DESC LIMIT ?')
   .all(id,before,limit).reverse().map(row => ({seq:row.seq,player:row.player,...JSON.parse(row.response)}))
 }
 function reserve(id,requestId,player) {
  return transaction(() => {
   const row = db.prepare('SELECT credits,lease_until FROM accounts WHERE id = ?').get(id)
   const prior = db.prepare('SELECT seq,player,response FROM turns WHERE account_id = ? AND request_id = ?').get(id,requestId)
   if (prior) {
    if (prior.player !== player) throw new GameError(409,'같은 요청은 같은 대사로만 다시 보낼 수 있어요.')
    return {completed:{seq:prior.seq,player,...JSON.parse(prior.response)},credits:row.credits}
   }
   if (row.lease_until > Date.now()) throw new GameError(409,'이전 턴의 응답을 만드는 중이에요. 잠시 후 다시 눌러 주세요.')
   if (!row.credits) throw new GameError(402,'크레딧을 충전하면 여기서 계속할 수 있어요.')
   const lease = randomUUID()
   db.prepare('UPDATE accounts SET lease = ?, lease_until = ? WHERE id = ?').run(lease,Date.now()+leaseMs,id)
   return {lease}
  })
 }
 function release(id,lease) {
  db.prepare('UPDATE accounts SET lease = NULL, lease_until = 0 WHERE id = ? AND lease = ?').run(id,lease)
 }
 function complete(id,lease,requestId,player,response) {
  return transaction(() => {
   const row = db.prepare('SELECT credits,lease FROM accounts WHERE id = ?').get(id)
   if (row.lease !== lease) throw new GameError(409,'응답 대기가 끝났어요. 다시 보내 주세요.')
   const next = db.prepare('SELECT COALESCE(MAX(seq),0)+1 AS seq FROM turns WHERE account_id = ?').get(id).seq
   db.prepare('INSERT INTO turns VALUES (?,?,?,?,?)').run(id,next,requestId,player,JSON.stringify(response))
   db.prepare('UPDATE accounts SET credits = credits - 1, lease = NULL, lease_until = 0 WHERE id = ?').run(id)
   return {completed:{seq:next,player,...response},credits:row.credits-1}
  })
 }
 return {issue,seedTrialCode,account,addCredits,latest,reserve,release,complete,close:()=>db.close()}
}

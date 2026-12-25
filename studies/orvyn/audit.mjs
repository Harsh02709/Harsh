// Storage prototype for Orvyn's recipient history. No network listener.
// The caller supplies a document/copy pair from an already trusted context.
import {DatabaseSync} from 'node:sqlite'

export function openJournal(file=':memory:'){
  const db=new DatabaseSync(file)
  db.exec(`
    PRAGMA foreign_keys=ON;
    PRAGMA busy_timeout=1500;
    CREATE TABLE IF NOT EXISTS copies (
      document TEXT NOT NULL,
      copy TEXT NOT NULL,
      PRIMARY KEY(document,copy)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS events (
      sequence INTEGER PRIMARY KEY,
      document TEXT NOT NULL,
      copy TEXT NOT NULL,
      request TEXT NOT NULL CHECK(length(request) BETWEEN 1 AND 128),
      action TEXT NOT NULL CHECK(action IN ('opened','downloaded')),
      logged_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      UNIQUE(document,copy,request),
      FOREIGN KEY(document,copy) REFERENCES copies(document,copy)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS copy_history ON events(document,copy,sequence DESC);
  `)
  const grant=db.prepare('INSERT INTO copies VALUES (?,?) ON CONFLICT DO NOTHING')
  const insert=db.prepare(`INSERT INTO events(document,copy,request,action) VALUES (?,?,?,?)
    ON CONFLICT(document,copy,request) DO NOTHING RETURNING sequence`)
  const previous=db.prepare('SELECT sequence,action FROM events WHERE document=? AND copy=? AND request=?')
  const page=db.prepare(`SELECT sequence,action,logged_at FROM events
    WHERE document=? AND copy=? AND sequence<? ORDER BY sequence DESC LIMIT ?`)
  function register(document,copy){grant.run(document,copy)}
  function record(document,copy,request,action){
    // Let the unique index arbitrate retries. The loser reads the winning row.
    const row=insert.get(document,copy,request,action)
    if(row)return {sequence:row.sequence,created:true}
    const existing=previous.get(document,copy,request)
    if(existing.action!==action)throw new Error('Request already used for another action')
    return {sequence:existing.sequence,created:false}
  }
  function history(document,copy,before=Number.MAX_SAFE_INTEGER,limit=20){
    if(!Number.isSafeInteger(before)||before<1||!Number.isInteger(limit)||limit<1||limit>100)
      throw new RangeError('Invalid page bounds')
    return page.all(document,copy,before,limit)
  }
  return {register,record,history,close:()=>db.close()}
}

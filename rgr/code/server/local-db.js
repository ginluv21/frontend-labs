import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync } from 'node:fs'

export function openLocalDatabase(file = '.data/saved.sqlite') {
  mkdirSync('.data', { recursive: true })
  const db = new DatabaseSync(file)
  db.exec(readFileSync('drizzle/0000_saved_advice.sql', 'utf8'))
  db.exec(readFileSync('drizzle/0001_bureau_complaints.sql', 'utf8'))
  db.exec(readFileSync('drizzle/0002_fact_cards.sql', 'utf8'))
  return {
    prepare(sql) {
      const statement = db.prepare(sql)
      return {
        all: () => ({ results: statement.all() }),
        bind: (...values) => ({ all: () => ({ results: statement.all(...values) }), run: () => statement.run(...values), first: () => statement.get(...values) ?? null }),
      }
    },
    close: () => db.close(),
  }
}

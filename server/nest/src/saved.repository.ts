import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { NewAdvice, SavedAdvice } from '../../../contracts/saved-advice.js'

export class SavedRepository {
  private readonly db: DatabaseSync

  constructor(file: string) {
    if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
    this.db = new DatabaseSync(file)
    try {
      const schema = new URL('../../../drizzle/0000_saved_advice.sql', import.meta.url)
      this.db.exec(readFileSync(schema, 'utf8'))
    } catch (error) {
      this.db.close()
      throw error
    }
  }

  findAll(): SavedAdvice[] {
    return this.db.prepare('SELECT id, source, text FROM saved_advice ORDER BY rowid DESC').all() as unknown as SavedAdvice[]
  }

  findOne(id: string): SavedAdvice | undefined {
    return this.db.prepare('SELECT id, source, text FROM saved_advice WHERE id = ?').get(id) as SavedAdvice | undefined
  }

  create({ source, text }: NewAdvice): SavedAdvice {
    this.db.prepare(`
      INSERT INTO saved_advice (id, source, text)
      SELECT ?, ?, ?
      WHERE NOT EXISTS (SELECT 1 FROM saved_advice WHERE source = ? AND text = ?)
    `).run(randomUUID(), source, text, source, text)

    const saved = this.db.prepare(`
      SELECT id, source, text FROM saved_advice WHERE source = ? AND text = ?
      ORDER BY rowid DESC LIMIT 1
    `).get(source, text) as SavedAdvice | undefined
    if (!saved) throw new Error('Запись не найдена после сохранения.')
    return saved
  }

  updateText(id: string, text: string): SavedAdvice | undefined {
    return this.db.prepare(`
      UPDATE saved_advice SET text = ? WHERE id = ?
      RETURNING id, source, text
    `).get(text, id) as SavedAdvice | undefined
  }

  onModuleDestroy() {
    this.db.close()
  }
}

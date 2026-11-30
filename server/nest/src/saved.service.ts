import { BadRequestException, Inject, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common'
import type { NewAdvice, SavedAdvice } from '../../../contracts/saved-advice.js'
import { SavedRepository } from './saved.repository.js'

export const FAIL_WRITES = Symbol('FAIL_WRITES')

function readFields(value: unknown, allowed: string[]): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new BadRequestException('Передай данные совета в JSON-объекте.')
  }
  if (Object.keys(value).some(key => !allowed.includes(key))) {
    throw new BadRequestException('Допустимые поля: ' + allowed.join(', ') + '.')
  }
  return value as Record<string, unknown>
}

function readText(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestException('Текст совета должен быть непустой строкой.')
  }
  const text = value.trim()
  if (text.length > 4000) throw new BadRequestException('Сократи текст совета до 4000 символов.')
  return text.replace(/[\u2010-\u2015\u2212]/g, '-')
}

function checkId(id: string) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(id)) {
    throw new BadRequestException('Используй идентификатор совета из копилки.')
  }
}

function requireAdvice(advice: SavedAdvice | undefined): SavedAdvice {
  if (!advice) throw new NotFoundException('Совет с таким идентификатором не найден.')
  return advice
}

@Injectable()
export class SavedService {
  constructor(
    private readonly repository: SavedRepository,
    @Inject(FAIL_WRITES) private readonly failWrites: boolean,
  ) {}

  findAll() {
    return this.withStorage('Не удалось загрузить список советов.', () => this.repository.findAll())
  }

  findOne(id: string) {
    checkId(id)
    const advice = this.withStorage('Не удалось загрузить совет.', () => this.repository.findOne(id))
    return requireAdvice(advice)
  }

  create(body: unknown) {
    const { source, text } = readFields(body, ['source', 'text'])
    if (source !== 'owl' && source !== 'kanye') {
      throw new BadRequestException('Выбери источник совета: owl или kanye.')
    }
    const advice: NewAdvice = { source, text: readText(text) }
    return this.write('Не удалось создать совет из-за внутренней ошибки.', () => this.repository.create(advice))
  }

  replace(id: string, body: unknown) {
    checkId(id)
    const { text } = readFields(body, ['text'])
    return this.edit(id, readText(text), 'Не удалось заменить текст совета из-за внутренней ошибки.')
  }

  update(id: string, body: unknown) {
    checkId(id)
    const fields = readFields(body, ['text'])
    if (!Object.hasOwn(fields, 'text')) return this.findOne(id)
    return this.edit(id, readText(fields.text), 'Не удалось обновить текст совета из-за внутренней ошибки.')
  }

  private edit(id: string, text: string, message: string) {
    const advice = this.write(message, () => this.repository.updateText(id, text))
    return requireAdvice(advice)
  }

  private write<T>(message: string, operation: () => T): T {
    return this.withStorage(message, () => {
      if (this.failWrites) throw new Error('Учебный сбой слоя записи.')
      return operation()
    })
  }

  private withStorage<T>(message: string, operation: () => T): T {
    try {
      return operation()
    } catch {
      throw new InternalServerErrorException(message)
    }
  }
}

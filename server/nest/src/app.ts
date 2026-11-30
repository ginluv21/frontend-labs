import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { SavedModule } from './saved.module.js'

export async function createSavedApp({
  file = '.data/saved.sqlite',
  failWrites = false,
}: { file?: string; failWrites?: boolean } = {}) {
  const app = await NestFactory.create(SavedModule.register(file, failWrites), {
    abortOnError: false,
    logger: false,
  })
  await app.init()
  return app
}

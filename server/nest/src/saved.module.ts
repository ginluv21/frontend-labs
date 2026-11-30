import { Module } from '@nestjs/common'
import type { DynamicModule } from '@nestjs/common'
import { SavedController } from './saved.controller.js'
import { SavedRepository } from './saved.repository.js'
import { FAIL_WRITES, SavedService } from './saved.service.js'

@Module({ controllers: [SavedController], providers: [SavedService] })
export class SavedModule {
  static register(file: string, failWrites: boolean): DynamicModule {
    return {
      module: SavedModule,
      providers: [
        { provide: SavedRepository, useFactory: () => new SavedRepository(file) },
        { provide: FAIL_WRITES, useValue: failWrites },
      ],
    }
  }
}

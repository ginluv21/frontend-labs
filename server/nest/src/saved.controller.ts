import { Body, Controller, Get, Header, Param, Patch, Post, Put } from '@nestjs/common'
import { SavedService } from './saved.service.js'

@Controller('api/saved')
export class SavedController {
  constructor(private readonly saved: SavedService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  findAll() {
    return this.saved.findAll()
  }

  @Get(':id')
  @Header('Cache-Control', 'no-store')
  findOne(@Param('id') id: string) {
    return this.saved.findOne(id)
  }

  @Post()
  create(@Body() body: unknown) {
    return this.saved.create(body)
  }

  @Put(':id')
  replace(@Param('id') id: string, @Body() body: unknown) {
    return this.saved.replace(id, body)
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: unknown) {
    return this.saved.update(id, body)
  }
}

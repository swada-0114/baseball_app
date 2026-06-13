import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

import { MenusController } from './menus/menus.controller';
import { TemplatesController } from './templates/templates.controller';
import { SessionsModule } from './sessions/sessions.module';
import { PrismaService } from './prisma/prisma.service';

@Module({
  imports: [SessionsModule],
  controllers: [AppController, MenusController, TemplatesController],
  providers: [
    AppService,
    PrismaService, // ← ★追加（これが無いとDIできない）
  ],
})
export class AppModule {}

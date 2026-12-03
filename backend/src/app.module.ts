import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

import { MenusController } from './menus/menus.controller';
import { TemplatesController } from './templates/templates.controller';
import { SessionsModule } from './sessions/sessions.module';
import { PrismaService } from './prisma/prisma.service';
import { PlayersController } from './players/players.controller';
import { PracticeRecordsController } from './players/practice-records.controller';
import { PracticeAnalyticsController } from './analytics/practice-analytics.controller';

@Module({
  imports: [SessionsModule],
  controllers: [AppController, MenusController, TemplatesController, PlayersController, PracticeRecordsController, PracticeAnalyticsController],
  providers: [
    AppService,
    PrismaService, // ← ★追加（これが無いとDIできない）
  ],
})
export class AppModule {}

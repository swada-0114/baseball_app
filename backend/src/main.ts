import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // フロント(5173)から叩くならCORSも一旦これでOK
  app.enableCors({ origin: 'http://localhost:5173' });

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port);

  console.log(`API listening on http://localhost:${port}`);
}
bootstrap();

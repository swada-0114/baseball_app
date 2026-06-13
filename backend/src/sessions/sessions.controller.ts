import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type SessionPayload = {
  id?: string;
  rowId: string;
  templateKey?: string;
  columns?: unknown[];
  items?: Record<string, unknown>[];
  note?: string;
  cellBg?: Record<string, string>;
  updatedAt?: string;
};

function serializeSession(body: SessionPayload) {
  return JSON.stringify({
    templateKey: body.templateKey ?? 'PITCHING',
    columns: body.columns ?? [],
    items: body.items ?? [],
    note: body.note ?? '',
    cellBg: body.cellBg ?? {},
    updatedAt: body.updatedAt ?? new Date().toISOString(),
  });
}

function toDto(rowSession: {
  id: string;
  rowId: string;
  memo: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  try {
    const parsed = JSON.parse(rowSession.memo || '{}');
    return {
      id: rowSession.id,
      rowId: rowSession.rowId,
      templateKey: parsed.templateKey ?? 'PITCHING',
      columns: Array.isArray(parsed.columns) ? parsed.columns : [],
      items: Array.isArray(parsed.items) ? parsed.items : [],
      note: parsed.note ?? '',
      cellBg: parsed.cellBg ?? {},
      createdAt: rowSession.createdAt,
      updatedAt: rowSession.updatedAt,
    };
  } catch {
    return {
      id: rowSession.id,
      rowId: rowSession.rowId,
      templateKey: 'PITCHING',
      columns: [],
      items: [],
      note: rowSession.memo ?? '',
      cellBg: {},
      createdAt: rowSession.createdAt,
      updatedAt: rowSession.updatedAt,
    };
  }
}

@Controller('sessions')
export class SessionsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async find(@Query('rowId') rowId?: string) {
    if (rowId) {
      const session = await this.prisma.rowSession.findUnique({ where: { rowId } });
      return session ? [toDto(session)] : [];
    }

    const sessions = await this.prisma.rowSession.findMany({
      orderBy: { updatedAt: 'desc' },
    });
    return sessions.map(toDto);
  }

  @Post()
  async create(@Body() body: SessionPayload) {
    if (!body.rowId) throw new NotFoundException('rowId is required');

    const row = await this.prisma.menuRow.findUnique({ where: { id: body.rowId } });
    if (!row) throw new NotFoundException(`rowId not found: ${body.rowId}`);

    const existing = await this.prisma.rowSession.findUnique({ where: { rowId: body.rowId } });
    if (existing) return toDto(existing);

    const created = await this.prisma.rowSession.create({
      data: {
        id: `sess_${Date.now()}`,
        rowId: body.rowId,
        memo: serializeSession(body),
      },
    });
    return toDto(created);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: SessionPayload) {
    const existing = await this.prisma.rowSession.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Session not found');

    const updated = await this.prisma.rowSession.update({
      where: { id },
      data: {
        memo: serializeSession({ ...body, rowId: existing.rowId }),
      },
    });
    return toDto(updated);
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    const existing = await this.prisma.rowSession.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Session not found');

    await this.prisma.rowSession.delete({ where: { id } });
    return { ok: true };
  }
}

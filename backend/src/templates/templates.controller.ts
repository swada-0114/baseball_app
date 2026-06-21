import { Body, Controller, Get, NotFoundException, Param, Post } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type CreateTemplateBody = {
  name: string;
  title?: string;
  location?: string;
  practiceType?: string;
  bookmarkLabel?: string;
  comment?: string;
  rows: Array<{
    startTime: string;
    menuName: string;
    note?: string;
  }>;
};

function toDto(template: any) {
  return {
    id: template.id,
    teamId: template.teamId,
    name: template.name,
    title: template.title,
    location: template.location,
    practiceType: template.practiceType ?? '通常練習',
    bookmarkLabel: template.bookmarkLabel,
    comment: template.comment,
    rows: template.rows.map((row: any) => ({
      id: row.id,
      startTime: row.startTime,
      menuName: row.menuName,
      note: row.note,
      order: row.order,
    })),
  };
}

@Controller('templates')
export class TemplatesController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async listTemplates() {
    const templates = await this.prisma.menuTemplate.findMany({
      orderBy: { updatedAt: 'desc' },
      include: { rows: { orderBy: { order: 'asc' } } },
    });
    return templates.map(toDto);
  }

  @Get(':templateId')
  async getTemplate(@Param('templateId') templateId: string) {
    const template = await this.prisma.menuTemplate.findUnique({
      where: { id: templateId },
      include: { rows: { orderBy: { order: 'asc' } } },
    });
    if (!template) throw new NotFoundException('Template not found');
    return toDto(template);
  }

  @Post()
  async createTemplate(@Body() body: CreateTemplateBody) {
    const rows = (body.rows ?? []).filter((row) => row.startTime && row.menuName);

    const template = await this.prisma.menuTemplate.create({
      data: {
        id: `tmpl_${Date.now()}`,
        teamId: 'team_001',
        name: body.name,
        title: body.title ?? body.name,
        location: body.location ?? '',
        practiceType: body.practiceType ?? '通常練習',
        bookmarkLabel: body.bookmarkLabel ?? '全体',
        comment: body.comment ?? '',
        rows: {
          create: rows.map((row, index) => ({
            id: `tmpl_row_${Date.now()}_${index}`,
            startTime: row.startTime,
            menuItemId: `template_${index}`,
            menuName: row.menuName,
            note: row.note ?? '',
            order: index,
          })),
        },
      },
      include: { rows: { orderBy: { order: 'asc' } } },
    });

    return toDto(template);
  }
}

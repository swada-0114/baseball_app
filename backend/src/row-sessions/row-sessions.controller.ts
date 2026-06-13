import { Body, Controller, Get, NotFoundException, Param, Post } from '@nestjs/common';
import { storeByRowId, storeBySessionId, SessionStoreItem } from './store';

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

/**
 * 互換用：昔の /row-sessions を残しつつ、中身は SessionStoreItem(rowId) に寄せる
 * - フロントは基本 /sessions を使う想定
 */
@Controller('row-sessions')
export class RowSessionsController {
  @Get(':rowId')
  getByRowId(@Param('rowId') rowId: string) {
    const sid = storeByRowId.get(String(rowId));
    if (!sid) throw new NotFoundException('RowSession not found');
    return storeBySessionId.get(String(sid));
  }

  @Post()
  create(@Body() body: any) {
    // 旧: practiceRowId を受け取っていた名残に対応
    const rowId = String(body.rowId ?? body.practiceRowId ?? '');
    if (!rowId) throw new NotFoundException('rowId(practiceRowId) is required');

    const now = new Date().toISOString();
    const id = String(body.id ?? uid());

    const created: SessionStoreItem = {
      id,
      rowId,
      templateKey: String(body.templateKey ?? 'NOTE_ONLY'),
      note: String(body.note ?? ''),
      columns: Array.isArray(body.columns) ? body.columns : [],
      items: Array.isArray(body.items) ? body.items : [],
      cellBg: body.cellBg ?? {},
      createdAt: now,
      updatedAt: now,
    };

    storeBySessionId.set(id, created);
    storeByRowId.set(rowId, id);

    return created;
  }
}

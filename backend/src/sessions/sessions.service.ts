import { Injectable, NotFoundException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class SessionsService {
  private readonly dataDir = path.resolve(process.cwd(), 'data');
  private readonly filePath = path.resolve(this.dataDir, 'sessions.json');

  // メモリにキャッシュ（毎回ファイル読むのを減らす）
  private sessions: any[] = [];

  constructor() {
    this.ensureDataFile();
    this.sessions = this.readAllFromFile();
  }

  // ===== file helpers =====
  private ensureDataFile() {
    if (!fs.existsSync(this.dataDir)) fs.mkdirSync(this.dataDir, { recursive: true });

    if (!fs.existsSync(this.filePath)) {
      fs.writeFileSync(this.filePath, '[]', 'utf-8');
      return;
    }

    // 壊れたJSONのときに落ちるのを防ぐ
    try {
      JSON.parse(fs.readFileSync(this.filePath, 'utf-8') || '[]');
    } catch {
      // 退避して初期化
      const backup = path.resolve(this.dataDir, `sessions.broken.${Date.now()}.json`);
      fs.copyFileSync(this.filePath, backup);
      fs.writeFileSync(this.filePath, '[]', 'utf-8');
    }
  }

  private readAllFromFile(): any[] {
    try {
      const txt = fs.readFileSync(this.filePath, 'utf-8') || '[]';
      const arr = JSON.parse(txt);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  private writeAllToFile(next: any[]) {
    // pretty = 2 で見やすく
    fs.writeFileSync(this.filePath, JSON.stringify(next, null, 2), 'utf-8');
  }

  private uid() {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  // ===== API =====

  // GET /sessions?rowId=xxx
  find(rowId?: string) {
    if (!rowId) return this.sessions;
    return this.sessions.filter((s) => String(s.rowId) === String(rowId));
  }

  // POST /sessions
  create(body: any) {
    const now = new Date().toISOString();
    const id = String(body?.id ?? this.uid());

    const created = {
      ...body,
      id,
      createdAt: body?.createdAt ?? now,
      updatedAt: body?.updatedAt ?? now,
    };

    this.sessions = [...this.sessions, created];
    this.writeAllToFile(this.sessions);
    return created;
  }

  // PUT /sessions/:id
  update(id: string, body: any) {
    const idx = this.sessions.findIndex((s) => String(s.id) === String(id));
    if (idx === -1) throw new NotFoundException('Session not found');

    const now = new Date().toISOString();
    const updated = {
      ...this.sessions[idx],
      ...body,
      id: String(id),
      updatedAt: body?.updatedAt ?? now,
    };

    const next = [...this.sessions];
    next[idx] = updated;

    this.sessions = next;
    this.writeAllToFile(this.sessions);
    return updated;
  }

  // DELETE /sessions/:id
  remove(id: string) {
    const idx = this.sessions.findIndex((s) => String(s.id) === String(id));
    if (idx === -1) throw new NotFoundException('Session not found');

    const deleted = this.sessions[idx];
    const next = this.sessions.filter((s) => String(s.id) !== String(id));

    this.sessions = next;
    this.writeAllToFile(this.sessions);
    return deleted;
  }
}

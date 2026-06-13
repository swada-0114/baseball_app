export type SessionStoreItem = {
  id: string;
  rowId: string;

  templateKey: string;
  note: string;

  columns: any[];
  items: any[];

  cellBg?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
};

// sessionId -> session
export const storeBySessionId = new Map<string, SessionStoreItem>();
// rowId -> sessionId（これが「作成済み判定」になる）
export const storeByRowId = new Map<string, string>();

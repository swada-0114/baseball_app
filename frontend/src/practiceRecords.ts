export type PracticeRecord = {
  id: string;
  playerId: string;
  rowId: string;
  pitches: number | null;
  swings: number | null;
  memo: string;
  updatedAt: string;
  player: { id: string; name: string; number: number | null };
  row: { id: string; startTime: string; menuName: string; menu: { id: string; title: string; date: string } };
};

export type PracticeSummary = {
  recordCount: number;
  activeDays: number;
  activePlayers: number;
  pitches: number | null;
  swings: number | null;
  pitchEntries: number;
  swingEntries: number;
};
export type AnalysisPlayer = { id: string; name: string; number: number | null; position: string; grade: string };
export type PracticeAnalysis = {
  period: 'week' | 'month';
  start: string;
  end: string;
  playerId: string | null;
  players: AnalysisPlayer[];
  summary: PracticeSummary;
  daily: (PracticeSummary & { date: string })[];
  byPlayer: (PracticeSummary & AnalysisPlayer)[];
};

export type Player = {
  id: string;
  name: string;
  number: number | null;
  grade: string;
  position: string;
  throws: string;
  bats: string;
  labels: string[];
};

export const activePlayerKey = 'dugout.activePlayerId';

export function playerTargetLabels(player: Player | null): string[] {
  if (!player) return [];
  return [...new Set([
    ...player.labels, player.grade, player.position,
    ...(['捕手', '内野手', '外野手'].includes(player.position) ? ['野手'] : []),
    `${player.throws}投${player.bats}打`, '選手',
  ].filter(Boolean))];
}

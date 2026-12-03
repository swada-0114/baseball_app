import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiUrl } from '../api';
import { dateKey, isDateKey, shiftMonth } from '../calendarDates';
import type { PracticeAnalysis } from '../analytics';
import './PracticeAnalytics.css';

const metrics = { pitches: { label: '投球数', unit: '球', color: '#176b4d' }, swings: { label: 'スイング数', unit: '回', color: '#327aa4' } };
const valueText = (value: number | null) => value === null ? '—' : value.toLocaleString('ja-JP');

export default function PracticeAnalytics({ playerId }: { playerId?: string }) {
  const [params, setParams] = useSearchParams();
  const period = params.get('period') === 'month' ? 'month' : 'week';
  const candidate = params.get('date');
  const anchor = isDateKey(candidate) ? candidate : dateKey();
  const selectedPlayer = playerId ?? params.get('playerId') ?? '';
  const metricKey = params.get('metric') === 'swings' ? 'swings' : 'pitches';
  const metric = metrics[metricKey];
  const sort = ['pitches', 'swings'].includes(params.get('sort') ?? '') ? params.get('sort')! : 'name';
  const [data, setData] = useState<PracticeAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const change = (key: string, value: string) => setParams(prev => { const next = new URLSearchParams(prev); if (value) next.set(key, value); else next.delete(key); return next; });

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(''); setData(null);
    const query = new URLSearchParams({ period, date: anchor });
    if (selectedPlayer) query.set('playerId', selectedPlayer);
    fetch(apiUrl(`/analytics/practice?${query}`), { cache: 'no-store', signal: controller.signal })
      .then(async res => { const body = await res.json(); if (!res.ok) throw new Error(body.message ?? '集計を取得できませんでした。'); return body as PracticeAnalysis; })
      .then(body => { if (!controller.signal.aborted) setData(body); })
      .catch(e => { if (!controller.signal.aborted) setError(String(e)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    const refresh = () => setRevision(value => value + 1);
    window.addEventListener('focus', refresh);
    return () => { controller.abort(); window.removeEventListener('focus', refresh); };
  }, [period, anchor, selectedPlayer, revision]);

  function move(offset: number) {
    if (period === 'month') change('date', shiftMonth(anchor, offset));
    else { const day = new Date(`${anchor}T12:00:00`); day.setDate(day.getDate() + 7 * offset); const key = dateKey(day); if (isDateKey(key)) change('date', key); }
  }
  const players = [...(data?.byPlayer ?? [])].sort((a, b) => {
    if (sort === 'pitches' || sort === 'swings') return (b[sort] ?? -1) - (a[sort] ?? -1) || a.name.localeCompare(b.name, 'ja');
    return a.name.localeCompare(b.name, 'ja');
  });

  return <section className="practice-analysis" aria-label="練習量集計" aria-busy={loading}>
    <div className="analysis-filters">
      <div className="analysis-segment" role="group" aria-label="集計期間">{(['week', 'month'] as const).map(value => <button key={value} className={period === value ? 'active' : ''} aria-pressed={period === value} onClick={() => change('period', value)}>{value === 'week' ? '週' : '月'}</button>)}</div>
      <label>基準日<input aria-label="集計の基準日" type="date" min="0001-01-01" max="9999-12-31" value={anchor} onChange={e => { if (isDateKey(e.target.value)) change('date', e.target.value); }} /></label>
      {!playerId && <label>対象選手<select aria-label="分析する選手" value={selectedPlayer} onChange={e => change('playerId', e.target.value)}><option value="">チーム全体</option>{data?.players.map(player => <option value={player.id} key={player.id}>{player.name}{player.number === null ? '' : ` #${player.number}`}</option>)}</select></label>}
      <div className="analysis-period-actions"><button className="button subtle analysis-icon" aria-label="前の期間" title="前の期間" onClick={() => move(-1)}><ChevronLeft size={18} /></button><button className="button subtle" onClick={() => change('date', dateKey())}>今{period === 'week' ? '週' : '月'}</button><button className="button subtle analysis-icon" aria-label="次の期間" title="次の期間" onClick={() => move(1)}><ChevronRight size={18} /></button><button className="button subtle analysis-icon" aria-label="集計を更新" title="集計を更新" disabled={loading} onClick={() => setRevision(value => value + 1)}><RefreshCw size={17} /></button></div>
    </div>
    {loading && <div className="empty" role="status">練習記録を集計中...</div>}
    {error && <div className="empty" role="alert">{error}<button className="button subtle" onClick={() => setRevision(value => value + 1)}>再取得</button></div>}
    {data && <>
      <div className="analysis-range"><h2>{data.start.replaceAll('-', '/')} – {data.end.replaceAll('-', '/')}</h2><span>選手別記録 / {period === 'week' ? '月曜始まり' : '月間'}</span></div>
      <dl className="analysis-summary">
        <div><dt>投球数合計</dt><dd>{valueText(data.summary.pitches)}<small>球</small></dd><p>数値入力 {data.summary.pitchEntries}件</p></div>
        <div><dt>スイング数合計</dt><dd>{valueText(data.summary.swings)}<small>回</small></dd><p>数値入力 {data.summary.swingEntries}件</p></div>
        <div><dt>記録のある日</dt><dd>{data.summary.activeDays}<small>日</small></dd><p>選手別記録 {data.summary.recordCount}件</p></div>
        <div><dt>{playerId ? '記録件数' : '記録のある選手'}</dt><dd>{playerId ? data.summary.recordCount : data.summary.activePlayers}<small>{playerId ? '件' : '名'}</small></dd><p>{playerId ? 'この期間の実施記録' : `対象 ${data.byPlayer.length}名`}</p></div>
      </dl>
      <section className="analysis-chart-section">
        <div className="analysis-section-head"><h2>日別の練習量</h2><div className="analysis-segment" role="group" aria-label="表示する記録">{(['pitches', 'swings'] as const).map(key => <button key={key} aria-pressed={metricKey === key} className={metricKey === key ? 'active' : ''} onClick={() => change('metric', key)}>{metrics[key].label}</button>)}</div></div>
        {data.summary.recordCount === 0 ? <div className="empty">この期間の選手別記録はありません。</div> : data.summary[metricKey] === null ? <div className="empty">この期間の{metric.label}は未入力です。</div> : <div className="analysis-chart" role="img" aria-label={`${metric.label}の日別推移。合計${data.summary[metricKey]}${metric.unit}`}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={data.daily} margin={{ top: 12, right: 12, bottom: 8, left: 0 }} accessibilityLayer>
              <CartesianGrid stroke="#e3e7e4" vertical={false} /><XAxis dataKey="date" tickFormatter={value => `${Number(String(value).slice(5, 7))}/${Number(String(value).slice(8))}`} minTickGap={20} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} /><YAxis allowDecimals={false} width={48} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip labelFormatter={label => String(label).replaceAll('-', '/')} formatter={value => [`${value} ${metric.unit}`, metric.label]} cursor={{ fill: '#eef3ef' }} />
              <Bar dataKey={metricKey} name={metric.label} fill={metric.color} radius={[3, 3, 0, 0]} maxBarSize={48} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>}
        <details className="analysis-daily-table"><summary>日別の集計表</summary><div className="analysis-table-scroll"><table><thead><tr><th>日付</th><th>投球数</th><th>スイング数</th><th>記録件数</th></tr></thead><tbody>{data.daily.map(day => <tr key={day.date}><th scope="row">{day.date}</th><td>{valueText(day.pitches)}</td><td>{valueText(day.swings)}</td><td>{day.recordCount}</td></tr>)}</tbody></table></div></details>
      </section>
      {!playerId && <section className="analysis-player-section"><div className="analysis-section-head"><h2>選手別集計</h2><label>並び順<select value={sort} onChange={e => change('sort', e.target.value)}><option value="name">名前順</option><option value="pitches">投球数順</option><option value="swings">スイング数順</option></select></label></div>
        {players.length === 0 ? <div className="empty">登録選手がいません。<Link to="/players">選手管理へ</Link></div> : <div className="analysis-table-scroll"><table><thead><tr><th>選手</th><th>投球数</th><th>スイング数</th><th>記録日数</th><th>記録件数</th></tr></thead><tbody>{players.map(player => <tr key={player.id}><th scope="row"><Link to={`/players/${player.id}`}>{player.name}</Link><small>{player.position || '未設定'}{player.number === null ? '' : ` / #${player.number}`}</small></th><td>{valueText(player.pitches)}</td><td>{valueText(player.swings)}</td><td>{player.activeDays}</td><td>{player.recordCount}</td></tr>)}</tbody></table></div>}
      </section>}
      <p className="analysis-notation">—：数値の記録なし・未入力</p>
    </>}
  </section>;
}

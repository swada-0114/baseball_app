import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiUrl } from '../api';
import { activePlayerKey, type Player } from '../players';
import type { PracticeRecord } from '../practiceRecords';
import './PlayerRecords.css';

async function request(path: string, init?: RequestInit) {
  const res = await fetch(apiUrl(path), init);
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message ?? '記録の取得・保存に失敗しました。');
  return data;
}

export function PlayerRecordEditor({ rowId, initialPlayerId }: { rowId: string; initialPlayerId?: string | null }) {
  const navigate = useNavigate();
  const [players, setPlayers] = useState<Player[]>([]);
  const [records, setRecords] = useState<PracticeRecord[]>([]);
  const [selected, setSelected] = useState('');
  const [pitches, setPitches] = useState('');
  const [swings, setSwings] = useState('');
  const [memo, setMemo] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError(''); setRecords([]); setPlayers([]); setSelected('');
    Promise.all([request('/players'), request(`/practice-records?rowId=${encodeURIComponent(rowId)}`)])
      .then(([list, saved]: [Player[], PracticeRecord[]]) => {
        if (cancelled) return;
        setPlayers(list); setRecords(saved);
        const active = initialPlayerId ?? localStorage.getItem(activePlayerKey) ?? '';
        const id = list.some(p => p.id === active) ? active : '';
        setSelected(id);
        const record = saved.find(r => r.playerId === id);
        setPitches(record?.pitches == null ? '' : String(record.pitches));
        setSwings(record?.swings == null ? '' : String(record.swings));
        setMemo(record?.memo ?? '');
      }).catch(e => { if (!cancelled) setError(String(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [rowId, initialPlayerId]);

  function choose(id: string) {
    setSelected(id); setStatus(''); setError('');
    const record = records.find(r => r.playerId === id);
    setPitches(record?.pitches == null ? '' : String(record.pitches));
    setSwings(record?.swings == null ? '' : String(record.swings));
    setMemo(record?.memo ?? '');
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!selected || busy || loading) return;
    setBusy(true); setError(''); setStatus('');
    try {
      const saved: PracticeRecord = await request('/practice-records', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: selected, rowId, pitches: pitches === '' ? null : Number(pitches), swings: swings === '' ? null : Number(swings), memo }),
      });
      setRecords(prev => [...prev.filter(r => r.id !== saved.id), saved]);
      setStatus(`${saved.player.name}さんの記録を保存しました。`);
    } catch (e) { setError(String(e)); }
    finally { setBusy(false); }
  }

  const saved = records.find(r => r.playerId === selected);
  async function remove() {
    if (!saved || busy || !window.confirm(`${saved.player.name}さんの、このメニューの実施記録を削除しますか？`)) return;
    setBusy(true); setError(''); setStatus('');
    try {
      await request(`/practice-records/${saved.id}`, { method: 'DELETE' });
      setRecords(prev => prev.filter(r => r.id !== saved.id));
      setPitches(''); setSwings(''); setMemo(''); setStatus('選手別記録を削除しました。');
    } catch (e) { setError(String(e)); }
    finally { setBusy(false); }
  }

  return <section className="personal-record-section">
    <div className="section-head"><h2>選手別の実施記録</h2><span className="tag">{records.length}名記録済み</span></div>
    {loading && <div className="empty">選手と記録を読み込み中...</div>}
    {error && <p className="personal-record-error" role="alert">{error}</p>}
    {status && <p className="personal-record-status" role="status">{status}</p>}
    {!loading && !players.length && <div className="empty">登録選手がいません。<button className="button subtle" onClick={() => navigate('/players')}>選手管理へ</button></div>}
    {!loading && players.length > 0 && <form onSubmit={save}>
      <fieldset disabled={busy} className="personal-record-fields">
        <label>記録する選手<select required value={selected} onChange={e => choose(e.target.value)}><option value="">選手を選択</option>{players.map(p => <option key={p.id} value={p.id}>{p.name}{p.number === null ? '' : ` #${p.number}`}</option>)}</select></label>
        <label>投球数<input type="number" min="0" max="10000" step="1" inputMode="numeric" value={pitches} onChange={e => setPitches(e.target.value)} /></label>
        <label>スイング数<input type="number" min="0" max="10000" step="1" inputMode="numeric" value={swings} onChange={e => setSwings(e.target.value)} /></label>
        <label className="personal-record-memo">個人メモ<textarea maxLength={2000} value={memo} onChange={e => setMemo(e.target.value)} /></label>
      </fieldset>
      <div className="hero-actions"><button className="button primary" disabled={busy || !selected}>{busy ? '保存中...' : saved ? '選手別記録を更新' : '選手別記録を保存'}</button>{saved && <button type="button" className="button subtle" disabled={busy} onClick={() => void remove()}>選手別記録を削除</button>}</div>
    </form>}
    {records.length > 0 && <div className="personal-record-list">{records.map(record => <article className="personal-record-entry" key={record.id}>
      <div><h3>{record.player.name}</h3><p>投球数：{record.pitches ?? '未入力'} / スイング数：{record.swings ?? '未入力'}</p>{record.memo && <p className="personal-record-text">{record.memo}</p>}<small>更新：{new Date(record.updatedAt).toLocaleString('ja-JP')}</small></div>
      <button className="button subtle" disabled={busy} onClick={() => choose(record.playerId)} aria-label={`${record.player.name}の記録を編集`}>編集</button>
    </article>)}</div>}
  </section>;
}

export default function PlayerRecordHistory() {
  const { playerId } = useParams();
  const navigate = useNavigate();
  const [player, setPlayer] = useState<Player | null>(null);
  const [records, setRecords] = useState<PracticeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError('');
    Promise.all([request('/players'), request(`/practice-records?playerId=${encodeURIComponent(playerId ?? '')}`)])
      .then(([players, list]: [Player[], PracticeRecord[]]) => {
        if (cancelled) return;
        const found = players.find(p => p.id === playerId);
        if (!found) throw new Error('選手が見つかりません。');
        setPlayer(found); setRecords(list);
      }).catch(e => { if (!cancelled) setError(String(e)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [playerId]);
  return <main className="app-shell plan-page-shell"><div className="page personal-record-history">
    <header className="topbar"><div className="brand"><button className="button subtle" onClick={() => navigate(`/players/${playerId}`)}>選手詳細</button><div><p className="eyebrow">PLAYER RECORDS</p><h1 className="title">{player?.name ?? '選手'}の練習記録</h1></div></div></header>
    {loading && <div className="empty">読み込み中...</div>}{error && <p role="alert">{error}</p>}
    {!loading && !error && (records.length === 0 ? <div className="empty">実施記録はまだありません。</div> : records.map(record => <article className="personal-record-entry" key={record.id}>
      <div><p>{record.row.menu.date} / {record.row.startTime}</p><h2>{record.row.menuName}</h2><p>{record.row.menu.title}</p><p>投球数：{record.pitches ?? '未入力'} / スイング数：{record.swings ?? '未入力'}</p>{record.memo && <p className="personal-record-text">{record.memo}</p>}</div>
      <button className="button subtle" onClick={() => navigate(`/rows/${record.rowId}/session?menuId=${record.row.menu.id}&playerId=${encodeURIComponent(record.playerId)}`)}>メニューを開く</button>
    </article>))}
  </div></main>;
}

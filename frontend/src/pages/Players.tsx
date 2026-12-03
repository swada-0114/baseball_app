import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiUrl } from '../api';
import { activePlayerKey, playerTargetLabels, type Player } from '../players';
import './Players.css';

const empty = { name: '', number: '', grade: '', position: '', throws: '右', bats: '右', labels: [] as string[] };
const grades = ['1年生', '2年生', '3年生', '4年生', '社会人', 'その他'];
const positions = ['投手', '捕手', '内野手', '外野手'];

async function request(path: string, init?: RequestInit) {
  const res = await fetch(apiUrl(path), init);
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message ?? '通信に失敗しました。');
  return data;
}

export default function Players() {
  const navigate = useNavigate();
  const [players, setPlayers] = useState<Player[]>([]);
  const [activeId, setActiveId] = useState(() => localStorage.getItem(activePlayerKey) ?? '');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(empty);
  const [label, setLabel] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try { setPlayers(await request('/players')); }
    catch (e) { setError(String(e)); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  function open(player?: Player) {
    setEditing(player?.id ?? null);
    setForm(player ? { ...player, number: player.number === null ? '' : String(player.number) } : { ...empty, labels: [] });
    setLabel(''); setError(''); setStatus(''); setShowForm(true);
  }

  function addLabel() {
    const value = label.trim();
    if (!value) return;
    if (value.length > 30 || /[、,／/・\s]/.test(value) || form.labels.length >= 20) {
      setError('ラベルは区切り文字を含まない30文字以内、20個までです。'); return;
    }
    setForm(prev => ({ ...prev, labels: [...new Set([...prev.labels, value])] }));
    setLabel(''); setError('');
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (label.trim()) { setError('入力中のラベルを「追加」するか、空にしてください。'); return; }
    setBusy(true); setError(''); setStatus('');
    try {
      const saved: Player = await request(editing ? `/players/${editing}` : '/players', {
        method: editing ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, name: form.name.trim(), number: form.number === '' ? null : Number(form.number) }),
      });
      setPlayers(prev => [...prev.filter(p => p.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name, 'ja')));
      setShowForm(false); setStatus(`${saved.name}さんを保存しました。`);
    } catch (e) { setError(String(e)); }
    finally { setBusy(false); }
  }

  async function remove(player: Player) {
    if (!window.confirm(`${player.name}さんの選手情報を削除しますか？`)) return;
    setBusy(true); setError(''); setStatus('');
    try {
      await request(`/players/${player.id}`, { method: 'DELETE' });
      setPlayers(prev => prev.filter(p => p.id !== player.id));
      if (activeId === player.id) { localStorage.removeItem(activePlayerKey); setActiveId(''); }
      if (editing === player.id) setShowForm(false);
      setStatus(`${player.name}さんを削除しました。`);
    } catch (e) { setError(String(e)); }
    finally { setBusy(false); }
  }

  const filtered = players.filter(player => [player.name, String(player.number ?? ''), ...playerTargetLabels(player)].join(' ').toLowerCase().includes(query.trim().toLowerCase()));

  return <main className="app-shell plan-page-shell"><div className="page players-page">
    <header className="topbar">
      <div className="brand"><button className="button subtle" onClick={() => navigate('/')}>ホーム</button><div><p className="eyebrow">TEAM ROSTER</p><h1 className="title">選手管理</h1></div></div>
      <button className="button primary" disabled={loading || busy} onClick={() => open()}>選手を登録</button>
    </header>
    {error && <div className="empty plan-alert error" role="alert">{error} <button className="button subtle" disabled={busy} onClick={() => void load()}>再取得</button></div>}
    {status && <p className="players-status" role="status">{status}</p>}
    <div className="players-filters">
      <label>選手を検索<input aria-label="選手を検索" placeholder="名前・背番号・ラベル" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <label>ホームに表示する選手（この端末）<select value={players.some(p => p.id === activeId) ? activeId : ''} disabled={loading || busy} onChange={e => {
        const id = e.target.value; setActiveId(id);
        if (id) localStorage.setItem(activePlayerKey, id); else localStorage.removeItem(activePlayerKey);
      }}><option value="">未選択</option>{players.map(p => <option key={p.id} value={p.id}>{p.name}{p.number !== null ? ` #${p.number}` : ''}</option>)}</select></label>
    </div>
    {showForm && <section className="players-editor">
      <h2>{editing ? '選手を編集' : '選手を登録'}</h2>
      <form onSubmit={save}>
        <fieldset disabled={busy} className="players-fields">
          <label>名前（必須）<input required maxLength={60} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
          <label>背番号<input type="number" min="0" max="999" step="1" value={form.number} onChange={e => setForm({ ...form, number: e.target.value })} /></label>
          <label>学年<select value={form.grade} onChange={e => setForm({ ...form, grade: e.target.value })}><option value="">未設定</option>{grades.map(value => <option key={value}>{value}</option>)}</select></label>
          <label>ポジション<select value={form.position} onChange={e => setForm({ ...form, position: e.target.value })}><option value="">未設定</option>{positions.map(value => <option key={value}>{value}</option>)}</select></label>
          <label>投げ<select value={form.throws} onChange={e => setForm({ ...form, throws: e.target.value })}>{['右', '左', '両'].map(value => <option key={value}>{value}</option>)}</select></label>
          <label>打ち<select value={form.bats} onChange={e => setForm({ ...form, bats: e.target.value })}>{['右', '左', '両'].map(value => <option key={value}>{value}</option>)}</select></label>
          <div className="players-labels-field"><label>自由ラベル<div className="target-custom-row"><input placeholder="例：A班、リハビリ組" value={label} onChange={e => setLabel(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addLabel(); } }} /><button type="button" className="button subtle" onClick={addLabel}>追加</button></div></label>
            <div className="players-tags">{form.labels.map(value => <button type="button" className="target-chip selected" key={value} aria-label={`${value}を削除`} onClick={() => setForm({ ...form, labels: form.labels.filter(v => v !== value) })}>{value} ×</button>)}</div>
          </div>
        </fieldset>
        <div className="hero-actions"><button className="button primary" disabled={busy}>{busy ? '保存中...' : '保存する'}</button><button type="button" className="button subtle" disabled={busy} onClick={() => setShowForm(false)}>キャンセル</button></div>
      </form>
    </section>}
    <div className="section-head"><h2>登録選手 <span className="section-note">{players.length}名</span></h2></div>
    {loading ? <div className="empty">読み込み中...</div> : filtered.length === 0 ? <div className="empty">{players.length ? '条件に一致する選手はいません。' : '選手はまだ登録されていません。'}</div> :
      <div className="players-list">{filtered.map(player => <article className="player-row" key={player.id}>
        <div className="player-number">{player.number === null ? '—' : player.number}</div>
        <div className="player-info"><h3><Link to={`/players/${player.id}`}>{player.name}</Link>{activeId === player.id && <span className="tag">ホーム表示</span>}</h3><p>{[player.grade, player.position, `${player.throws}投${player.bats}打`].filter(Boolean).join(' / ')}</p><div className="players-tags">{player.labels.map(value => <span className="tag" key={value}>{value}</span>)}</div></div>
        <div className="player-actions"><button className="button subtle" onClick={() => navigate(`/players/${player.id}/records`)} aria-label={`${player.name}の練習記録`}>記録</button><button className="button subtle" disabled={busy} aria-label={`${player.name}を編集`} onClick={() => open(player)}>編集</button><button className="button subtle" disabled={busy} aria-label={`${player.name}を削除`} onClick={() => void remove(player)}>削除</button></div>
      </article>)}</div>}
  </div></main>;
}

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { apiUrl } from '../api';
import type { Player } from '../players';
import type { PracticeRecord } from '../practiceRecords';
import PracticeAnalytics from '../components/PracticeAnalytics';
import './PlayerRecords.css';
import './PlayerDetail.css';

export default function PlayerDetail() {
  const { playerId } = useParams();
  const [player, setPlayer] = useState<Player | null>(null);
  const [records, setRecords] = useState<PracticeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(''); setPlayer(null); setRecords([]);
    async function read(path: string) {
      const res = await fetch(apiUrl(path), { signal: controller.signal, cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message ?? '選手情報を取得できませんでした。');
      return data;
    }
    Promise.all([read(`/players/${encodeURIComponent(playerId ?? '')}`), read(`/practice-records?playerId=${encodeURIComponent(playerId ?? '')}`)])
      .then(([profile, history]: [Player, PracticeRecord[]]) => {
        if (!controller.signal.aborted) { setPlayer(profile); setRecords(history); }
      })
      .catch(e => { if (!controller.signal.aborted) setError(String(e)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    const refresh = () => setRevision(value => value + 1);
    window.addEventListener('focus', refresh);
    return () => { controller.abort(); window.removeEventListener('focus', refresh); };
  }, [playerId, revision]);

  return <main className="app-shell plan-page-shell"><div className="page player-detail-page">
    <header className="topbar"><div className="brand"><Link className="button subtle" to="/players"><ArrowLeft size={16} />選手一覧</Link><div><p className="eyebrow">PLAYER PROFILE</p><h1 className="title">選手詳細</h1></div></div></header>
    {loading && <div className="empty" role="status">選手情報を読み込み中...</div>}
    {error && <div className="empty" role="alert">{error}<button className="button subtle" onClick={() => setRevision(value => value + 1)}>再取得</button></div>}
    {player && <>
      <section className="player-profile" aria-label="選手プロフィール">
        <div className="profile-number">{player.number === null ? '—' : `#${player.number}`}</div>
        <div className="profile-identity"><h2>{player.name}</h2><dl><div><dt>学年</dt><dd>{player.grade || '未設定'}</dd></div><div><dt>ポジション</dt><dd>{player.position || '未設定'}</dd></div><div><dt>投打</dt><dd>{player.throws}投{player.bats}打</dd></div></dl>
          <div className="profile-labels" aria-label="所属ラベル">{player.labels.length ? player.labels.map(label => <span className="tag" key={label}>{label}</span>) : <span>ラベル未設定</span>}</div>
        </div>
      </section>
      <PracticeAnalytics playerId={player.id} />
      <section className="player-recent-records" aria-label="直近の練習記録"><div className="analysis-section-head"><h2>直近の練習記録</h2><Link to={`/players/${player.id}/records`}>すべての記録 <ArrowUpRight size={16} /></Link></div>
        {!records.length ? <div className="empty">実施記録はまだありません。</div> : records.slice(0, 5).map(record => <article className="personal-record-entry" key={record.id}>
          <div><p>{record.row.menu.date} / {record.row.startTime}</p><h3>{record.row.menuName}</h3><p>{record.row.menu.title}</p><p>投球数：{record.pitches ?? '未入力'} / スイング数：{record.swings ?? '未入力'}</p>{record.memo && <p className="personal-record-text">{record.memo}</p>}</div>
          <Link className="button subtle" to={`/rows/${record.rowId}/session?menuId=${encodeURIComponent(record.row.menu.id)}&playerId=${encodeURIComponent(player.id)}`}>記録を開く<ArrowUpRight size={16} /></Link>
        </article>)}
      </section>
    </>}
  </div></main>;
}

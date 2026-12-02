import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { apiUrl } from '../api';
import { dateKey, formatDay, isDateKey, monthDays, shiftMonth } from '../calendarDates';
import ScheduleViews from '../components/ScheduleViews';
import './Calendar.css';

type Menu = { id: string; title: string; date: string; practiceType: string; bookmarkLabel: string; startTime: string | null; location: string };

export default function Calendar() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const candidate = params.get('date');
  const selected = isDateKey(candidate) ? candidate : dateKey();
  const month = selected.slice(0, 7);
  const today = dateKey();
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true); setError('');
    try {
      const res = await fetch(apiUrl('/menus'), { cache: 'no-store', signal });
      if (!res.ok) throw new Error('予定を取得できませんでした。');
      const list: Menu[] = await res.json();
      if (!signal?.aborted) setMenus(list);
    } catch (e) { if (!signal?.aborted) setError(String(e)); }
    finally { if (!signal?.aborted) setLoading(false); }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    const refresh = () => { void load(controller.signal); };
    window.addEventListener('focus', refresh);
    return () => { controller.abort(); window.removeEventListener('focus', refresh); };
  }, [load]);
  const byDate = useMemo(() => {
    const grouped = new Map<string, Menu[]>();
    for (const menu of menus) grouped.set(menu.date, [...(grouped.get(menu.date) ?? []), menu]);
    for (const list of grouped.values()) list.sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? '') || a.title.localeCompare(b.title, 'ja'));
    return grouped;
  }, [menus]);
  const days = useMemo(() => monthDays(selected), [selected]);
  const chosen = byDate.get(selected) ?? [];
  const monthlyCount = menus.filter(menu => menu.date.startsWith(month)).length;
  const choose = (date: string) => setParams({ date });

  return <main className="app-shell plan-page-shell"><div className="page calendar-page">
    <header className="topbar"><div className="brand"><button className="button subtle" onClick={() => navigate('/')}>ホーム</button><div><p className="eyebrow">TEAM SCHEDULE</p><h1 className="title">予定管理</h1></div></div>
      <button className="button primary calendar-command" onClick={() => navigate(`/menus/new?date=${selected}`)}><Plus size={18} aria-hidden="true" />予定を作成</button>
    </header>
    <ScheduleViews />
    {error && <div className="empty plan-alert error" role="alert">{error}<button className="button subtle" onClick={() => void load()}>再取得</button></div>}
    <div className="calendar-layout">
      <section className="calendar-month" aria-label="月間カレンダー" aria-busy={loading}>
        <div className="calendar-toolbar">
          <div className="calendar-month-picker"><label htmlFor="calendar-month">表示月</label><input id="calendar-month" aria-label="表示月" type="month" value={month} min="0001-01" max="9999-12" onChange={e => { const date = `${e.target.value}-01`; if (isDateKey(date)) choose(date); }} /></div>
          <div className="calendar-month-actions"><button className="button subtle calendar-icon" aria-label="前の月" title="前の月" onClick={() => choose(shiftMonth(selected, -1))}><ChevronLeft size={20} /></button><button className="button subtle" onClick={() => choose(today)}>今日</button><button className="button subtle calendar-icon" aria-label="次の月" title="次の月" onClick={() => choose(shiftMonth(selected, 1))}><ChevronRight size={20} /></button></div>
        </div>
        <p className="calendar-count" role="status">{loading ? '読み込み中...' : error ? '取得に失敗しました' : `今月の予定 ${monthlyCount}件`}</p>
        <div className="calendar-weekdays" aria-hidden="true">{['日', '月', '火', '水', '木', '金', '土'].map(day => <span key={day}>{day}</span>)}</div>
        <div className="calendar-days">
          {days.map(date => {
            const list = byDate.get(date) ?? [];
            return <button key={date} className={`calendar-day ${date.startsWith(month) ? '' : 'outside'} ${date === selected ? 'selected' : ''} ${date === today ? 'today' : ''}`} aria-label={`${date} ${list.length}件`} aria-pressed={date === selected} aria-current={date === today ? 'date' : undefined} onClick={() => choose(date)}>
              <span className="calendar-day-number">{Number(date.slice(-2))}</span>
              <span className="calendar-day-count">{loading || error ? '' : list.length ? `${list.length}件` : ''}</span>
              <span className="calendar-day-preview" aria-hidden="true">{list.slice(0, 2).map(menu => <span key={menu.id}>{menu.practiceType || '練習'}</span>)}</span>
            </button>;
          })}
        </div>
      </section>
      <section className="calendar-agenda" aria-label="選択日の予定">
        <div className="calendar-agenda-head"><p className="eyebrow">DAILY SCHEDULE</p><h2>{formatDay(selected)}</h2>{!loading && !error && <span className="section-note">{chosen.length}件の予定</span>}</div>
        {loading ? <div className="empty">読み込み中...</div> : error ? <div className="empty">予定を確認するには再取得してください。</div> : chosen.length === 0 ? <div className="empty">この日の予定は未登録です。</div> : chosen.map(menu => <article className="calendar-agenda-item" key={menu.id}>
          <div className="calendar-agenda-time">{menu.startTime || '時刻未設定'}</div><h3><button onClick={() => navigate(`/menus/${menu.id}`)}>{menu.title}</button></h3>
          <div className="menu-meta"><span className="tag">{menu.practiceType}</span><span className="tag">{menu.bookmarkLabel}</span></div>{menu.location && <p className="section-note">{menu.location}</p>}
          <div className="hero-actions"><button className="button subtle" onClick={() => navigate(`/menus/${menu.id}`)}>詳細・記録</button><button className="button subtle" aria-label={`${menu.title}を編集`} onClick={() => navigate(`/menus/${menu.id}/edit`)}>編集</button></div>
        </article>)}
        <button className="button primary calendar-add-day" onClick={() => navigate(`/menus/new?date=${selected}`)}><Plus size={18} aria-hidden="true" />この日に予定を追加</button>
      </section>
    </div>
  </div></main>;
}

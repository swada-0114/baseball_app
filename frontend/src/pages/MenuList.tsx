import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiUrl } from "../api";
import ScheduleViews from '../components/ScheduleViews';

type MenuListItem = {
  id: string;
  title: string;
  date: string;
  practiceType?: string;
  bookmarkLabel: string;
};

function getLocalDateString() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

function formatDateLabel(date: string) {
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return date;
  const weekdays = ["日", "月", "火", "水", "木", "金", "土"];
  return `${d.getMonth() + 1}/${d.getDate()}(${weekdays[d.getDay()]})`;
}

export default function MenuList() {
  const navigate = useNavigate();
  const [menus, setMenus] = useState<MenuListItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(apiUrl("/menus"), { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      })
      .then((list) => {
        setMenus(list);
        setError(null);
      })
      .catch((e) => setError(String(e)));
  }, []);

  const groupedMenus = useMemo(() => {
    const today = getLocalDateString();
    const sorted = [...menus].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    return {
      today: sorted.filter((menu) => menu.date === today),
      upcoming: sorted.filter((menu) => menu.date > today).reverse(),
      past: sorted.filter((menu) => menu.date < today),
    };
  }, [menus]);

  function renderMenu(menu: MenuListItem) {
    return (
      <button className="schedule-row" key={menu.id} onClick={() => navigate(`/menus/${menu.id}`)}>
        <div className="schedule-date">
          <strong>{formatDateLabel(menu.date)}</strong>
          <span>{menu.date}</span>
        </div>
        <div className="schedule-main">
          <h3>{menu.title}</h3>
          <div className="menu-meta">
            <span className="tag">{menu.practiceType ?? "通常練習"}</span>
            <span className="tag">{menu.bookmarkLabel}</span>
          </div>
        </div>
        <span className="schedule-arrow">›</span>
      </button>
    );
  }

  return (
    <main className="app-shell plan-page-shell">
      <div className="page">
        <header className="topbar plan-topbar">
          <div className="brand">
            <button className="button subtle" onClick={() => navigate(-1)}>
              戻る
            </button>
            <div>
              <p className="eyebrow">SCHEDULE MANAGER</p>
              <h1 className="title">予定管理</h1>
            </div>
          </div>
          <button className="button primary plan-save-button" onClick={() => navigate("/menus/new")}>
            新規作成
          </button>
        </header>

        <ScheduleViews />
        {error && <div className="empty plan-alert error">エラー: {error}</div>}

        <section className="schedule-summary">
          <div>
            <span>今日</span>
            <strong>{groupedMenus.today.length}</strong>
          </div>
          <div>
            <span>今後</span>
            <strong>{groupedMenus.upcoming.length}</strong>
          </div>
          <div>
            <span>過去</span>
            <strong>{groupedMenus.past.length}</strong>
          </div>
        </section>

        <section className="schedule-section">
          <div className="section-head" style={{ marginTop: 0 }}>
            <div>
              <h2>今日の予定</h2>
              <p className="section-note">同日の朝練・夜練・対象別メニューをまとめて確認できます。</p>
            </div>
          </div>
          {groupedMenus.today.length === 0 ? <div className="empty">今日の予定は未登録です。</div> : groupedMenus.today.map(renderMenu)}
        </section>

        <section className="schedule-section">
          <div className="section-head">
            <div>
              <h2>今後の予定</h2>
              <p className="section-note">次回以降の練習予定を日付順に表示します。</p>
            </div>
          </div>
          {groupedMenus.upcoming.length === 0 ? <div className="empty">今後の予定は未登録です。</div> : groupedMenus.upcoming.map(renderMenu)}
        </section>

        <section className="schedule-section">
          <div className="section-head">
            <div>
              <h2>過去の予定</h2>
              <p className="section-note">実施済みの練習メニューを遡って確認できます。</p>
            </div>
          </div>
          {groupedMenus.past.length === 0 ? <div className="empty">過去の予定はありません。</div> : groupedMenus.past.map(renderMenu)}
        </section>
      </div>
    </main>
  );
}

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiUrl } from "../api";

type Menu = {
  id: string;
  title: string;
  date: string;
  bookmarkLabel: string;
};

const primaryFeatures = [
  { label: "予定作成", icon: "P", status: "テンプレート対応" },
  { label: "選手管理", icon: "M", status: "次に実装" },
  { label: "カレンダー", icon: "C", status: "設計中" },
];

const utilityFeatures = [
  { label: "筋トレ記録", icon: "W", text: "重量・回数" },
  { label: "ランキング", icon: "R", text: "練習量集計" },
  { label: "その他", icon: "G", text: "設定・分析・出力" },
];

function formatDate(date: string) {
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return { month: "--", day: date };
  return {
    month: `${d.getMonth() + 1}月`,
    day: String(d.getDate()).padStart(2, "0"),
  };
}

function pickTodayMenu(menus: Menu[]) {
  if (menus.length === 0) return null;
  const today = new Date().toISOString().slice(0, 10);
  const sorted = [...menus].sort((a, b) => a.date.localeCompare(b.date));
  return (
    sorted.find((menu) => menu.date === today) ??
    sorted.find((menu) => menu.date > today) ??
    [...sorted].reverse()[0]
  );
}

export default function Home() {
  const navigate = useNavigate();
  const [menus, setMenus] = useState<Menu[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(apiUrl("/menus"))
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return await r.json();
      })
      .then((list) => setMenus(list))
      .catch((e) => setError(String(e)));
  }, []);

  const todayMenu = useMemo(() => pickTodayMenu(menus), [menus]);
  const todayDate = todayMenu ? formatDate(todayMenu.date) : null;
  const recordUrl = todayMenu ? `/menus/${todayMenu.id}` : null;

  return (
    <main className="app-shell compact-home">
      <div className="page">
        <header className="topbar">
          <div className="brand">
            <div className="brand-mark">B</div>
            <div>
              <p className="eyebrow">BASEBALL OPERATIONS</p>
              <h1 className="title">運営ダッシュボード</h1>
            </div>
          </div>
          <button className="settings-button" onClick={() => navigate("/more")} aria-label="設定">
            ⚙
          </button>
        </header>

        {error && <div className="empty">API取得エラー: {error}</div>}

        <section className="today-layout">
          <div className="panel today-card">
            <div className="today-date">
              <span>{todayDate?.month ?? "--"}</span>
              {todayDate?.day ?? "--"}
            </div>
            <div className="today-main">
              <p className="eyebrow">TODAY'S PRACTICE</p>
              <h2 className="title" style={{ fontSize: 28 }}>
                {todayMenu?.title ?? "今日のメニューは未登録です"}
              </h2>
              <div className="menu-meta">
                <span className="tag">{todayMenu?.date ?? "日付未設定"}</span>
                <span className="tag">{todayMenu?.bookmarkLabel ?? "対象未設定"}</span>
                <span className="status-pill done">予定反映済み</span>
              </div>
            </div>
          </div>

          <div className="main-action-grid">
            <button
              className="button primary action-tile"
              onClick={() => todayMenu && navigate(`/menus/${todayMenu.id}`)}
              disabled={!todayMenu}
            >
              <span>今日のメニュー</span>
              <small>予定表とPDF共有</small>
            </button>
            <button className="button dark action-tile" onClick={() => recordUrl && navigate(recordUrl)} disabled={!recordUrl}>
              <span>実施記録</span>
              <small>メニューごとに入力</small>
            </button>
          </div>
        </section>

        <section>
          <div className="section-head">
            <div>
              <h2>主要機能</h2>
              <p className="section-note">毎日使う導線だけをホームに残します。</p>
            </div>
          </div>
          <div className="home-feature-grid">
            {primaryFeatures.map((feature) => (
              <button
                className="feature-card compact-feature"
                key={feature.label}
                onClick={() => (feature.label === "予定作成" ? navigate("/menus/new") : navigate("/more"))}
              >
                <div className="feature-icon">{feature.icon}</div>
                <div>
                  <div className="feature-title">{feature.label}</div>
                  <p className="feature-text">{feature.status}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="utility-grid">
            {utilityFeatures.map((feature) => (
              <button className="utility-card" key={feature.label} onClick={() => navigate("/more")}>
                <div className="utility-icon">{feature.icon}</div>
                <div>
                  <div className="feature-title">{feature.label}</div>
                  <p className="feature-text">{feature.text}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="section-head">
            <div>
              <h2>直近の練習</h2>
              <p className="section-note">作成・投稿した予定はここにも反映されます。</p>
            </div>
          </div>
          {!error && menus.length === 0 && <div className="empty">登録済みメニューがありません。</div>}
          <div className="menu-list">
            {menus.slice(0, 3).map((m) => {
              const d = formatDate(m.date);
              return (
                <button className="menu-card" key={m.id} onClick={() => navigate(`/menus/${m.id}`)}>
                  <div className="date-box">
                    <span>{d.month}</span>
                    {d.day}
                  </div>
                  <div>
                    <h3 className="menu-title">{m.title}</h3>
                    <div className="menu-meta">
                      <span className="tag">{m.date}</span>
                      <span className="tag">{m.bookmarkLabel}</span>
                    </div>
                  </div>
                  <span className="status-pill done">詳細へ</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}

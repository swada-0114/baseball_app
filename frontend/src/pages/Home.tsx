import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiUrl } from "../api";
import { activePlayerKey, playerTargetLabels, type Player } from "../players";

type Menu = {
  id: string;
  title: string;
  date: string;
  practiceType?: string;
  bookmarkLabel: string;
};

type HomeAction = {
  label: string;
  icon: string;
  text: string;
  onClick: () => void;
  disabled?: boolean;
};

function formatDate(date: string) {
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return { month: "--", day: date };
  return {
    month: `${d.getMonth() + 1}月`,
    day: String(d.getDate()).padStart(2, "0"),
  };
}

function getLocalDateString() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

type HomeMenuState = "today" | "upcoming" | "past" | "empty";

function splitLabels(label: string) {
  return label
    .split(/[、,／\/・\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function getMenuMatchScore(menu: Menu, labels: string[]) {
  const targetLabels = splitLabels(menu.bookmarkLabel);
  if (targetLabels.includes("全体")) return 2;
  return targetLabels.some((label) => labels.includes(label)) ? 3 : 0;
}

function pickHomeMenu(menus: Menu[], labels: string[]): {
  menu: Menu | null;
  state: HomeMenuState;
  todayMenus: Menu[];
  relatedTodayMenus: Menu[];
} {
  const empty = { menu: null, state: "empty" as const, todayMenus: [], relatedTodayMenus: [] };
  if (menus.length === 0) return empty;
  const today = getLocalDateString();
  const sorted = [...menus].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  const todayMenus = sorted.filter((menu) => menu.date === today);

  if (todayMenus.length > 0) {
    const rankedTodayMenus = [...todayMenus].sort((a, b) => getMenuMatchScore(a, labels) - getMenuMatchScore(b, labels) || a.id.localeCompare(b.id));
    const matchedTodayMenu = [...rankedTodayMenus].reverse().find((menu) => getMenuMatchScore(menu, labels) > 0);
    const menu = matchedTodayMenu ?? rankedTodayMenus[rankedTodayMenus.length - 1];
    return {
      menu,
      state: "today",
      todayMenus,
      relatedTodayMenus: todayMenus.filter((item) => item.id !== menu.id),
    };
  }

  const upcomingMenu = sorted.find((menu) => menu.date > today);
  if (upcomingMenu) {
    return { menu: upcomingMenu, state: "upcoming", todayMenus, relatedTodayMenus: todayMenus };
  }

  return { menu: [...sorted].reverse()[0], state: "past", todayMenus, relatedTodayMenus: todayMenus };
}

export default function Home() {
  const navigate = useNavigate();
  const [menus, setMenus] = useState<Menu[]>([]);
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [playerError, setPlayerError] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [activePage, setActivePage] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const loadMenus = useCallback(() => {
    fetch(apiUrl("/menus"), { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return await r.json();
      })
      .then((list) => {
        setMenus(list);
        setError(null);
      })
      .catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    loadMenus();
    window.addEventListener("focus", loadMenus);
    return () => window.removeEventListener("focus", loadMenus);
  }, [loadMenus]);

  useEffect(() => {
    let cancelled = false;
    async function loadPlayer() {
      const id = localStorage.getItem(activePlayerKey);
      if (!id) { setCurrentPlayer(null); setPlayerError(''); return; }
      try {
        const res = await fetch(apiUrl('/players'), { cache: 'no-store' });
        if (!res.ok) throw new Error('選手情報を取得できませんでした。');
        const list: Player[] = await res.json();
        if (!cancelled) { setCurrentPlayer(list.find(player => player.id === id) ?? null); setPlayerError(''); }
      } catch {
        if (!cancelled) { setCurrentPlayer(null); setPlayerError('選手情報を取得できませんでした。'); }
      }
    }
    void loadPlayer();
    window.addEventListener('focus', loadPlayer);
    window.addEventListener('storage', loadPlayer);
    return () => { cancelled = true; window.removeEventListener('focus', loadPlayer); window.removeEventListener('storage', loadPlayer); };
  }, []);

  const labels = useMemo(() => playerTargetLabels(currentPlayer), [currentPlayer]);
  const homeMenu = useMemo(() => pickHomeMenu(menus, labels), [menus, labels]);
  const todayMenu = homeMenu.menu;
  const relatedTodayMenus = homeMenu.relatedTodayMenus.slice(0, 3);
  const relatedTodayCount = homeMenu.relatedTodayMenus.length;
  const playerLabelText = [currentPlayer?.position, currentPlayer?.grade, ...(currentPlayer?.labels ?? [])].filter(Boolean).join(" / ");
  const todayDate = todayMenu ? formatDate(todayMenu.date) : null;
  const todayLabel =
    homeMenu.state === "today"
      ? todayMenu && currentPlayer && getMenuMatchScore(todayMenu, labels) > 0
        ? "YOUR PRACTICE"
        : "TODAY'S PRACTICE"
      : homeMenu.state === "upcoming"
        ? "NEXT PRACTICE"
        : homeMenu.state === "past"
          ? "LAST PRACTICE"
          : "TODAY'S PRACTICE";
  const statusLabel =
    homeMenu.state === "today"
      ? todayMenu && currentPlayer && getMenuMatchScore(todayMenu, labels) > 0
        ? "対象メニュー"
        : "今日の予定"
      : homeMenu.state === "upcoming"
        ? "次回予定"
        : homeMenu.state === "past"
          ? "直近履歴"
          : "未登録";

  const todayActions: HomeAction[] = [
    {
      label: "実施記録",
      icon: "R",
      text: "練習ごとの記録入力",
      onClick: () => todayMenu && navigate(`/menus/${todayMenu.id}`),
      disabled: !todayMenu,
    },
    {
      label: "予定作成",
      icon: "P",
      text: "テンプレートから作成",
      onClick: () => navigate("/menus/new"),
    },
    {
      label: "選手管理",
      icon: "M",
      text: "選手情報を一元管理",
      onClick: () => navigate("/players"),
    },
    {
      label: "予定管理",
      icon: "C",
      text: "過去の予定まで確認",
      onClick: () => navigate("/calendar"),
    },
  ];

  const featureActions: HomeAction[] = [
    {
      label: "試合記録",
      icon: "G",
      text: "試合結果を入力",
      onClick: () => navigate("/more"),
    },
    {
      label: "スコアブック",
      icon: "B",
      text: "簡易記録は無料",
      onClick: () => navigate("/more"),
    },
    {
      label: "練習量分析",
      icon: "A",
      text: "週・月ごとの練習量",
      onClick: () => navigate("/analytics"),
    },
    {
      label: "専門記録",
      icon: "S",
      text: "投手・打撃・守備",
      onClick: () => navigate("/more"),
    },
    {
      label: "筋トレ記録",
      icon: "W",
      text: "重量・回数・種目",
      onClick: () => navigate("/more"),
    },
    {
      label: "ランキング",
      icon: "R",
      text: "練習量のチーム内比較",
      onClick: () => navigate("/analytics?sort=pitches"),
    },
    {
      label: "出欠管理",
      icon: "C",
      text: "参加状況の共有",
      onClick: () => navigate("/more"),
    },
    {
      label: "テンプレート",
      icon: "T",
      text: "よく使う練習を保存",
      onClick: () => navigate("/menus/new"),
    },
  ];

  const premiumActions = [
    {
      label: "詳細スコアブック",
      badge: "Team Pro",
      text: "打席結果・投手成績・場面別成績を連動",
      onClick: () => navigate("/more"),
    },
    {
      label: "AIコーチング",
      badge: "AI Coach",
      text: "練習と試合の相関から課題を言語化",
      onClick: () => navigate("/more"),
    },
    {
      label: "広告管理",
      badge: "Starter",
      text: "チーム単位で広告を非表示に変更",
      onClick: () => navigate("/more"),
    },
  ];

  const pricingPlans = [
    { name: "Starter", badge: "広告削除", text: "チーム単位で広告を非表示" },
    { name: "Team Pro", badge: "試合活用", text: "詳細スコアブック・個人成績" },
    { name: "AI Coach", badge: "分析強化", text: "相関分析・個別フィードバック" },
  ];

  function handleTouchEnd(x: number) {
    if (touchStartX === null) return;
    const diff = touchStartX - x;
    if (Math.abs(diff) > 48) {
      setActivePage((current) => (diff > 0 ? Math.min(2, current + 1) : Math.max(0, current - 1)));
    }
    setTouchStartX(null);
  }

  return (
    <main className="app-shell compact-home">
      <div className="page">
        <header className="topbar home-topbar">
          <div className="brand home-brand">
            <div className="brand-mark">DM</div>
            <div>
              <p className="eyebrow">DUGOUT MANAGER</p>
              <h1 className="title">ＤＭ大学硬式野球部</h1>
              <p className="home-user">{currentPlayer ? `${currentPlayer.name}さん / 選手${playerLabelText ? ` / ${playerLabelText}` : ''}` : '選手未選択'}</p>
            </div>
          </div>
          <button className="settings-button" onClick={() => navigate("/more")} aria-label="設定">
            ⚙
          </button>
        </header>

        {error && <div className="empty">API取得エラー: {error}</div>}
        {playerError && <div className="empty" role="alert">{playerError}</div>}

        <nav className="home-tabs" aria-label="ホーム画面の切り替え">
          {["Today", "Tools", "Pro"].map((label, index) => (
            <button
              key={label}
              className={`home-tab ${activePage === index ? "active" : ""}`}
              onClick={() => setActivePage(index)}
            >
              {label}
            </button>
          ))}
        </nav>

        <section
          className="home-swipe-shell"
          onTouchStart={(e) => setTouchStartX(e.changedTouches[0].clientX)}
          onTouchEnd={(e) => handleTouchEnd(e.changedTouches[0].clientX)}
        >
          <div className="home-pages" style={{ transform: `translateX(-${activePage * 100}%)` }}>
            <div className="home-page">
              <div className={`home-page-inner today-page-inner ${relatedTodayMenus.length > 0 ? "has-related" : ""}`}>
                <button
                  className="today-hero-card"
                  onClick={() => (todayMenu ? navigate(`/menus/${todayMenu.id}`) : navigate("/menus/new"))}
                >
                  <div className="today-date">
                    <span>{todayDate?.month ?? formatDate(getLocalDateString()).month}</span>
                    {todayDate?.day ?? formatDate(getLocalDateString()).day}
                  </div>
                  <div className="today-hero-main">
                    <p className="eyebrow">{todayLabel}</p>
                    <h2>{todayMenu?.title ?? "今日の練習は未登録です"}</h2>
                    <div className="menu-meta">
                      <span className="tag">{todayMenu?.date ?? getLocalDateString()}</span>
                      <span className="tag">{todayMenu?.practiceType ?? "通常練習"}</span>
                      <span className="tag">{todayMenu?.bookmarkLabel ?? "対象未設定"}</span>
                      <span className={`status-pill ${homeMenu.state === "today" ? "done" : ""}`}>{statusLabel}</span>
                    </div>
                  </div>
                  <span className="today-hero-action" aria-hidden="true">›</span>
                </button>

                {relatedTodayMenus.length > 0 && (
                  <section className="today-related-card" aria-label="今日のチーム内予定">
                    <div className="today-related-head">
                      <span>今日のチーム内予定</span>
                      <small>他{relatedTodayCount}件</small>
                    </div>
                    <div className="today-related-list">
                      {relatedTodayMenus.map((menu) => (
                        <button key={menu.id} onClick={() => navigate(`/menus/${menu.id}`)}>
                          <span>{menu.title}</span>
                          <small>{menu.practiceType ?? "通常練習"} / {menu.bookmarkLabel}</small>
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                <div className="medium-action-grid">
                  {todayActions.map((action) => (
                    <button
                      className="medium-action-card"
                      key={action.label}
                      onClick={action.onClick}
                      disabled={action.disabled}
                    >
                      <div className="feature-icon">{action.icon}</div>
                      <div>
                        <div className="feature-title">{action.label}</div>
                        <p className="feature-text">{action.text}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="home-page">
              <div className="home-page-inner tools-page-inner">
                <div className="feature-page-grid">
                  {featureActions.map((action) => (
                    <button className="feature-square-card" key={action.label} onClick={action.onClick}>
                      <div className="feature-icon">{action.icon}</div>
                      <div>
                        <div className="feature-title">{action.label}</div>
                        <p className="feature-text">{action.text}</p>
                      </div>
                    </button>
                  ))}
                </div>
                <button className="scorebook-basic-card" onClick={() => navigate("/more")}>
                  <div>
                    <span className="premium-badge">Free</span>
                    <h2>簡易スコアブックから始める</h2>
                    <p>試合結果を残し、選手管理へ連動。詳細分析はProで拡張できます。</p>
                  </div>
                  <strong>試合記録</strong>
                </button>
              </div>
            </div>

            <div className="home-page">
              <div className="home-page-inner pro-page-inner">
                <div className="premium-action-grid">
                  {premiumActions.map((action) => (
                    <button className="premium-action-card" key={action.label} onClick={action.onClick}>
                      <div>
                        <span className="premium-badge">{action.badge}</span>
                        <h2>{action.label}</h2>
                        <p>{action.text}</p>
                      </div>
                      <strong>設計中</strong>
                    </button>
                  ))}
                </div>

                <section className="pricing-promo" aria-label="料金モデル">
                  <div>
                    <p className="eyebrow">SUBSCRIPTION MODEL</p>
                    <h2>チーム単位サブスク</h2>
                    <p>
                      人数レンジ制で料金を管理。期間が長いほど割引し、Starter以上で広告を非表示にできます。
                    </p>
                  </div>
                  <div className="pricing-plan-grid">
                    {pricingPlans.map((plan) => (
                      <button className="pricing-plan-card" key={plan.name} onClick={() => navigate("/more")}>
                        <span>{plan.badge}</span>
                        <strong>{plan.name}</strong>
                        <small>{plan.text}</small>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          </div>
        </section>

        <div className="page-dots" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <span key={index} className={`page-dot ${activePage === index ? "active" : ""}`} />
          ))}
        </div>
      </div>

      <aside className="ad-banner" aria-label="広告枠">
        <span>AD</span>
        <strong>Freeプラン広告枠</strong>
        <small>Starterプランでチーム全員の広告を非表示</small>
      </aside>
    </main>
  );
}

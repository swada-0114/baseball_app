import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiUrl } from "../api";

type Row = {
  id: string;
  startTime: string;
  menuItemId: string;
  menuName: string;
  note?: string;
  sessionId?: string | null;
  playerRecordCount?: number;
};

type MenuDetail = {
  id: string;
  teamId: string;
  title: string;
  date: string;
  location?: string;
  practiceType?: string;
  targetGroupIds: string[];
  bookmarkLabel: string;
  comment?: string;
  rows: Row[];
};

export default function MenuDetailPage() {
  const { menuId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<MenuDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!menuId) return;

    fetch(apiUrl(`/menus/${menuId}?t=${Date.now()}`), { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return await r.json();
      })
      .then((json) => {
        json.rows.sort((a: Row, b: Row) => a.startTime.localeCompare(b.startTime));
        setData(json);
      })
      .catch((e) => setError(String(e)));
  }, [menuId]);

  const progress = useMemo(() => {
    const total = data?.rows.length ?? 0;
    const done = data?.rows.filter((r) => r.sessionId || r.playerRecordCount).length ?? 0;
    return { total, done, rate: total ? Math.round((done / total) * 100) : 0 };
  }, [data]);

  function buildShareText(menu: MenuDetail) {
    const rows = menu.rows.map((r) => {
      const done = r.sessionId || r.playerRecordCount ? " 記録済" : "";
      const note = r.note ? ` / ${r.note}` : "";
      return `・${r.startTime} ${r.menuName}${note}${done}`;
    });

    return [
      `【${menu.title}】${menu.date}`,
      `場所: ${menu.location ?? "未設定"} / 種別: ${menu.practiceType ?? "通常練習"} / 対象: ${menu.bookmarkLabel}`,
      menu.comment ? `連絡: ${menu.comment}` : "",
      "",
      ...rows,
    ]
      .filter(Boolean)
      .join("\n");
  }

  async function copyShareText() {
    if (!data) return;
    const text = buildShareText(data);
    try {
      await navigator.clipboard.writeText(text);
      alert("共有用テキストをコピーしました。");
    } catch {
      window.prompt("共有用テキスト", text);
    }
  }

  async function deleteMenu() {
    if (!data) return;
    if (!confirm(`「${data.title}」と、紐づく全体記録・選手別記録を削除しますか？`)) return;

    setDeleting(true);
    try {
      const res = await fetch(apiUrl(`/menus/${data.id}`), { method: "DELETE" });
      if (!res.ok) throw new Error(`DELETE HTTP ${res.status}`);
      navigate("/");
    } catch (e) {
      setError(String(e));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="app-shell">
      <div className="page">
        <header className="topbar">
          <div className="brand">
            <button className="button subtle" onClick={() => navigate(-1)}>
              戻る
            </button>
            <div>
              <p className="eyebrow">PRACTICE MENU</p>
              <h1 className="title">{data?.title ?? "練習メニュー詳細"}</h1>
            </div>
          </div>
          <div className="hero-actions" style={{ marginTop: 0 }}>
            <button className="button" onClick={copyShareText} disabled={!data}>
              共有文をコピー
            </button>
            <button className="button" onClick={() => navigate(`/menus/${menuId}/edit`)} disabled={!data}>
              編集
            </button>
            <button className="button" onClick={deleteMenu} disabled={!data || deleting}>
              削除
            </button>
            <button className="button dark" onClick={() => navigate(`/menus/${menuId}/print`)} disabled={!data}>
              PDF表示
            </button>
          </div>
        </header>

        {!data && !error && <div className="empty">読み込み中...</div>}
        {error && <div className="empty">API取得エラー: {error}</div>}

        {data && (
          <div className="detail-grid">
            <section>
              <div className="panel">
                <p className="eyebrow">OVERVIEW</p>
                <h2 className="title" style={{ fontSize: 26 }}>
                  {data.title}
                </h2>
                <p className="subtitle">{data.comment || "練習の狙いと共有事項をここで確認できます。"}</p>
                <div className="menu-meta" style={{ marginTop: 14 }}>
                  <span className="tag">日付: {data.date}</span>
                  <span className="tag">種別: {data.practiceType ?? "通常練習"}</span>
                  <span className="tag">場所: {data.location ?? "未設定"}</span>
                  <span className="tag">対象: {data.bookmarkLabel}</span>
                </div>
              </div>

              <div className="section-head">
                <div>
                  <h2>タイムライン</h2>
                  <p className="section-note">行を選ぶと、そのメニューの実施記録を作成できます。</p>
                </div>
              </div>

              <div className="timeline">
                {data.rows.map((r) => (
                  <button
                    className="timeline-row"
                    key={r.id}
                    onClick={() => navigate(`/rows/${r.id}/session?menuId=${data.id}`)}
                  >
                    <div className="time">{r.startTime}</div>
                    <div>
                      <div className="row-title">{r.menuName}</div>
                      {r.note && <div className="row-note">{r.note}</div>}
                    </div>
                    <span className={`status-pill ${r.sessionId || r.playerRecordCount ? "done" : ""}`}>
                      {r.playerRecordCount ? `${r.playerRecordCount}名記録済み` : r.sessionId ? "記録済み" : "未記録"}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            <aside className="panel">
              <p className="eyebrow">RECORD PROGRESS</p>
              <h2 className="title" style={{ fontSize: 24 }}>
                {progress.rate}% 完了
              </h2>
              <p className="subtitle">
                {progress.total}項目中{progress.done}項目の実施記録が作成されています。
              </p>
              <div className="metrics">
                <div className="metric-card">
                  <div className="metric-value">{progress.total}</div>
                  <div className="metric-label">メニュー数</div>
                </div>
                <div className="metric-card">
                  <div className="metric-value">{progress.done}</div>
                  <div className="metric-label">記録済み</div>
                </div>
                <div className="metric-card">
                  <div className="metric-value">{progress.total - progress.done}</div>
                  <div className="metric-label">未記録</div>
                </div>
              </div>
              <button
                className="button primary"
                style={{ width: "100%", marginTop: 16 }}
                onClick={() => data.rows[0] && navigate(`/rows/${data.rows[0].id}/session?menuId=${data.id}`)}
              >
                最初の記録を入力
              </button>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import type { Session, TableColumn } from "../session/types";
import { apiUrl } from "../api";
import { PlayerRecordEditor } from './PlayerRecords';

type RowLite = {
  id: string;
  startTime: string;
  menuName: string;
  note?: string;
  sessionId?: string | null;
};

type MenuLite = {
  id: string;
  title: string;
  date: string;
  location?: string;
  rows: RowLite[];
};

const templates: Record<string, { label: string; columns: TableColumn[]; defaultRows: number }> = {
  PITCHING: {
    label: "投手記録",
    defaultRows: 4,
    columns: [
      { key: "player", label: "選手", type: "text" },
      { key: "pitches", label: "球数", type: "number" },
      { key: "intensity", label: "強度", type: "text" },
      { key: "fatigue", label: "疲労度", type: "number" },
    ],
  },
  HITTING: {
    label: "打撃記録",
    defaultRows: 4,
    columns: [
      { key: "player", label: "選手", type: "text" },
      { key: "swings", label: "スイング数", type: "number" },
      { key: "quality", label: "打球評価", type: "text" },
      { key: "note", label: "メモ", type: "text" },
    ],
  },
  CONDITION: {
    label: "コンディション",
    defaultRows: 4,
    columns: [
      { key: "player", label: "選手", type: "text" },
      { key: "condition", label: "状態", type: "text" },
      { key: "load", label: "負荷", type: "number" },
      { key: "care", label: "ケア", type: "text" },
    ],
  },
};

function uid() {
  return `sess_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
}

function buildBlankSession(rowId: string, templateKey = "PITCHING"): Session {
  const template = templates[templateKey];
  return {
    id: uid(),
    rowId,
    templateKey,
    columns: template.columns,
    items: Array.from({ length: template.defaultRows }).map(() =>
      Object.fromEntries(template.columns.map((c) => [c.key, ""])),
    ),
    note: "",
    cellBg: {},
    updatedAt: new Date().toISOString(),
  };
}

export default function RowSessionDetail() {
  const navigate = useNavigate();
  const location = useLocation();
  const { rowId } = useParams();
  const menuId = useMemo(() => new URLSearchParams(location.search).get("menuId"), [location.search]);

  const [menu, setMenu] = useState<MenuLite | null>(null);
  const [row, setRow] = useState<RowLite | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!rowId || !menuId) {
      setError("URLに menuId または rowId がありません。");
      setLoading(false);
      return;
    }

    const currentRowId = rowId;
    const currentMenuId = menuId;

    async function load() {
      try {
        setLoading(true);
        setError(null);

        const menuRes = await fetch(apiUrl(`/menus/${currentMenuId}?t=${Date.now()}`), { cache: "no-store" });
        if (!menuRes.ok) throw new Error(`menu HTTP ${menuRes.status}`);
        const menuJson: MenuLite = await menuRes.json();
        const found = menuJson.rows.find((r) => String(r.id) === String(currentRowId));
        if (!found) throw new Error("対象の練習行が見つかりません。");

        const sessionRes = await fetch(apiUrl(`/sessions?rowId=${encodeURIComponent(currentRowId)}&t=${Date.now()}`), {
          cache: "no-store",
        });
        if (!sessionRes.ok) throw new Error(`sessions HTTP ${sessionRes.status}`);
        const list: Session[] = await sessionRes.json();

        setMenu(menuJson);
        setRow(found);
        setSession(list[0] ?? buildBlankSession(currentRowId));
      } catch (e) {
        setError(String(e));
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [menuId, rowId]);

  function applyTemplate(templateKey: string) {
    if (!rowId) return;
    setSession((prev) => ({
      ...buildBlankSession(rowId, templateKey),
      id: prev?.id ?? uid(),
      note: prev?.note ?? "",
    }));
  }

  function updateCell(rowIndex: number, key: string, value: string) {
    setSession((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.map((item, index) => (index === rowIndex ? { ...item, [key]: value } : item)),
        updatedAt: new Date().toISOString(),
      };
    });
  }

  function updateNote(note: string) {
    setSession((prev) => {
      if (!prev && rowId) return { ...buildBlankSession(rowId), note };
      if (!prev) return prev;
      return { ...prev, note, updatedAt: new Date().toISOString() };
    });
  }

  function addRow() {
    setSession((prev) => {
      if (!prev) return prev;
      const blank = Object.fromEntries(prev.columns.map((c) => [c.key, ""]));
      return { ...prev, items: [...prev.items, blank], updatedAt: new Date().toISOString() };
    });
  }

  function removeRow() {
    setSession((prev) => {
      if (!prev || prev.items.length <= 1) return prev;
      return { ...prev, items: prev.items.slice(0, -1), updatedAt: new Date().toISOString() };
    });
  }

  async function saveSession() {
    if (!rowId || !session) return;
    setSaving(true);
    setError(null);
    setStatus(null);

    try {
      const payload = { ...session, rowId, updatedAt: new Date().toISOString() };
      const putRes = await fetch(apiUrl(`/sessions/${session.id}`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (putRes.ok) {
        setSession(await putRes.json());
        setStatus("実施記録を保存しました。メニュー一覧にも記録済みとして反映されます。");
        return;
      }

      if (putRes.status !== 404) throw new Error(`sessions PUT HTTP ${putRes.status}`);

      const { id: _unused, ...postBody } = payload;
      const postRes = await fetch(apiUrl("/sessions"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(postBody),
      });
      if (!postRes.ok) throw new Error(`sessions POST HTTP ${postRes.status}`);
      setSession(await postRes.json());
      setStatus("実施記録を保存しました。メニュー一覧にも記録済みとして反映されます。");
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }

  async function deleteSession() {
    if (!session?.id || !rowId) return;
    if (!confirm("この実施記録を削除しますか？")) return;

    setSaving(true);
    try {
      const res = await fetch(apiUrl(`/sessions/${session.id}`), { method: "DELETE" });
      if (!res.ok) throw new Error(`sessions DELETE HTTP ${res.status}`);
      setSession(buildBlankSession(rowId));
      setStatus("実施記録を削除しました。");
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }

  const activeTemplate = session?.templateKey ? templates[session.templateKey]?.label ?? session.templateKey : "投手記録";

  return (
    <main className="app-shell">
      <div className="page">
        <header className="topbar">
          <div className="brand">
            <button className="button subtle" onClick={() => navigate(-1)}>
              戻る
            </button>
            <div>
              <p className="eyebrow">PRACTICE RECORD</p>
              <h1 className="title">実施記録</h1>
            </div>
          </div>
        </header>

        {loading && <div className="empty">読み込み中...</div>}
        {error && <div className="empty">エラー: {error}</div>}
        {status && <div className="empty" style={{ color: "#0d5e43", borderColor: "#c8ebdc" }}>{status}</div>}

        {!loading && row && <>
          <p className="subtitle">{menu?.date} / {row.startTime} {row.menuName}</p>
          <PlayerRecordEditor key={row.id} rowId={row.id} initialPlayerId={new URLSearchParams(location.search).get('playerId')} />
        </>}

        {!loading && row && session && (
          <details className="team-record-details">
            <summary>全体記録</summary>
            <div className="hero-actions">
              <button className="button" onClick={deleteSession} disabled={saving || !session}>全体記録を削除</button>
              <button className="button primary" onClick={saveSession} disabled={saving || !session}>{saving ? '保存中...' : '全体記録を保存'}</button>
            </div>
          <div className="detail-grid">
            <section className="record-card" style={{ padding: 18 }}>
              <p className="eyebrow">TARGET MENU</p>
              <h2 className="title" style={{ fontSize: 26 }}>
                {row.startTime} {row.menuName}
              </h2>
              <p className="subtitle">
                {menu?.title} / {menu?.date} / {menu?.location ?? "場所未設定"}
              </p>
              {row.note && <div className="tag" style={{ marginTop: 10 }}>{row.note}</div>}

              <div className="section-head">
                <div>
                  <h2>記録テンプレート</h2>
                  <p className="section-note">メニューの種類に合わせて記録項目を切り替えます。</p>
                </div>
              </div>
              <div className="hero-actions" style={{ marginTop: 0 }}>
                {Object.entries(templates).map(([key, template]) => (
                  <button
                    className={session.templateKey === key ? "button primary" : "button"}
                    key={key}
                    onClick={() => applyTemplate(key)}
                  >
                    {template.label}
                  </button>
                ))}
              </div>

              <div className="section-head">
                <div>
                  <h2>{activeTemplate}</h2>
                  <p className="section-note">選手ごとの数値・所感を入力できます。</p>
                </div>
                <div className="hero-actions" style={{ marginTop: 0 }}>
                  <button className="button subtle" onClick={removeRow}>行を減らす</button>
                  <button className="button subtle" onClick={addRow}>行を追加</button>
                </div>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table className="record-table">
                  <thead>
                    <tr>
                      {session.columns.map((column) => (
                        <th key={column.key}>{column.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {session.items.map((item, rowIndex) => (
                      <tr key={rowIndex}>
                        {session.columns.map((column) => (
                          <td key={column.key}>
                            <input
                              value={item[column.key] ?? ""}
                              inputMode={column.type === "number" ? "numeric" : "text"}
                              onChange={(e) => updateCell(rowIndex, column.key, e.target.value)}
                              style={{
                                width: "100%",
                                minWidth: 100,
                                border: "1px solid #d7dfe8",
                                borderRadius: 8,
                                padding: "8px 9px",
                              }}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="field" style={{ marginTop: 16 }}>
                <label>全体メモ</label>
                <textarea
                  value={session.note ?? ""}
                  onChange={(e) => updateNote(e.target.value)}
                  placeholder="例: 投手陣は球数を抑えめに調整。内野陣は送球精度を重点確認。"
                />
              </div>
            </section>

            <aside className="panel">
              <p className="eyebrow">WHY THIS MATTERS</p>
              <h2 className="title" style={{ fontSize: 24 }}>
                現場で使える記録へ
              </h2>
              <p className="subtitle">
                メニュー単位で記録を残すことで、翌週の練習計画や選手別の負荷管理に活用できます。
              </p>
              <div className="metrics">
                <div className="metric-card">
                  <div className="metric-value">{session.items.length}</div>
                  <div className="metric-label">記録行</div>
                </div>
                <div className="metric-card">
                  <div className="metric-value">{session.columns.length}</div>
                  <div className="metric-label">項目</div>
                </div>
                <div className="metric-card">
                  <div className="metric-value">DB</div>
                  <div className="metric-label">保存先</div>
                </div>
              </div>
              <button
                className="button dark"
                style={{ width: "100%", marginTop: 16 }}
                onClick={() => menuId && navigate(`/menus/${menuId}`)}
              >
                メニューへ戻る
              </button>
            </aside>
          </div>
          </details>
        )}
      </div>
    </main>
  );
}

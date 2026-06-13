import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

type MenuRowInput = {
  id?: string;
  startTime: string;
  menuName: string;
  note: string;
};

type Template = {
  id: string;
  name: string;
  title: string;
  location: string;
  bookmarkLabel: string;
  comment: string;
  rows: Array<MenuRowInput & { id: string; order: number }>;
};

type CreatedMenu = {
  id: string;
  title: string;
};

const blankRows: MenuRowInput[] = [
  { startTime: "06:30", menuName: "動的アップ", note: "" },
  { startTime: "06:45", menuName: "キャッチボール", note: "" },
  { startTime: "07:05", menuName: "メイン練習", note: "" },
];

export default function MenuCreate() {
  const navigate = useNavigate();
  const { menuId } = useParams();
  const isEdit = Boolean(menuId);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState("");
  const [bookmarkLabel, setBookmarkLabel] = useState("全体");
  const [comment, setComment] = useState("");
  const [rows, setRows] = useState<MenuRowInput[]>(blankRows);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showTemplateCreate, setShowTemplateCreate] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [createdMenu, setCreatedMenu] = useState<CreatedMenu | null>(null);
  const [templateChoiceName, setTemplateChoiceName] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("http://localhost:3001/templates")
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      })
      .then(setTemplates)
      .catch(() => setTemplates([]));
  }, []);

  useEffect(() => {
    if (!menuId) return;

    fetch(`http://localhost:3001/menus/${menuId}?t=${Date.now()}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      })
      .then((menu) => {
        setTitle(menu.title);
        setDate(menu.date);
        setLocation(menu.location ?? "");
        setBookmarkLabel(menu.bookmarkLabel ?? "全体");
        setComment(menu.comment ?? "");
        setRows(
          menu.rows.map((row: any) => ({
            id: row.id,
            startTime: row.startTime,
            menuName: row.menuName,
            note: row.note ?? "",
          })),
        );
      })
      .catch((e) => setError(String(e)));
  }, [menuId]);

  const validRows = useMemo(() => rows.filter((row) => row.startTime && row.menuName), [rows]);

  function updateRow(index: number, patch: Partial<MenuRowInput>) {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function addRow() {
    setRows((prev) => [...prev, { startTime: "", menuName: "", note: "" }]);
  }

  function removeRow(index: number) {
    setRows((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  }

  function applyTemplate(template: Template) {
    setTitle((prev) => prev || template.title);
    setLocation(template.location);
    setBookmarkLabel(template.bookmarkLabel || "全体");
    setComment(template.comment);
    setRows(template.rows.map((row) => ({ startTime: row.startTime, menuName: row.menuName, note: row.note })));
    setShowTemplates(false);
    setStatus(`テンプレート「${template.name}」を反映しました。`);
  }

  async function createTemplate(name = templateName) {
    if (!name.trim()) {
      setError("テンプレート名を入力してください。");
      return null;
    }

    const res = await fetch("http://localhost:3001/templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        title: title || name,
        location,
        bookmarkLabel,
        comment,
        rows: validRows,
      }),
    });
    if (!res.ok) throw new Error(`templates POST HTTP ${res.status}`);
    const created = await res.json();
    setTemplates((prev) => [created, ...prev]);
    setTemplateName("");
    setShowTemplateCreate(false);
    setStatus(`テンプレート「${created.name}」を保存しました。`);
    return created;
  }

  function validate() {
    if (!title.trim()) return "タイトルを入力してください。";
    if (!date) return "日付を入力してください。";
    if (validRows.length === 0) return "メニュー行を1件以上入力してください。";
    return null;
  }

  async function submitMenu() {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError(null);
    setStatus(null);

    try {
      const endpoint = isEdit ? `http://localhost:3001/menus/${menuId}` : "http://localhost:3001/menus";
      const res = await fetch(endpoint, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, date, location, bookmarkLabel, comment, rows: validRows }),
      });
      if (!res.ok) throw new Error(`menus ${isEdit ? "PUT" : "POST"} HTTP ${res.status}`);
      const saved = await res.json();

      if (isEdit) {
        navigate(`/menus/${saved.id}`);
        return;
      }

      setCreatedMenu({ id: saved.id, title: saved.title });
      setTemplateChoiceName(`${saved.title} テンプレート`);
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }

  async function saveTemplateAndOpenMenu() {
    if (!createdMenu) return;
    try {
      setSaving(true);
      await createTemplate(templateChoiceName);
      navigate(`/menus/${createdMenu.id}`);
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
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
              <p className="eyebrow">CREATE PRACTICE PLAN</p>
              <h1 className="title">{isEdit ? "予定編集" : "予定作成"}</h1>
            </div>
          </div>
          <div className="hero-actions" style={{ marginTop: 0 }}>
            {!isEdit && (
              <>
                <button className="button" onClick={() => setShowTemplates((v) => !v)}>
                  テンプレートを使う
                </button>
                <button className="button subtle" onClick={() => setShowTemplateCreate((v) => !v)}>
                  テンプレート作成
                </button>
              </>
            )}
            <button className="button primary" onClick={submitMenu} disabled={saving}>
              {saving ? "保存中..." : isEdit ? "更新" : "投稿"}
            </button>
          </div>
        </header>

        {error && <div className="empty">エラー: {error}</div>}
        {status && <div className="empty" style={{ color: "#0d5e43", borderColor: "#c8ebdc" }}>{status}</div>}

        {createdMenu && (
          <section className="modal-panel">
            <div className="modal-card">
              <p className="eyebrow">TEMPLATE SAVE</p>
              <h2>この予定をテンプレート化しますか？</h2>
              <p className="subtitle">
                保存しておくと、次回から「テンプレートを使う」ボタンですぐに呼び出せます。
              </p>
              <div className="field" style={{ marginTop: 14 }}>
                <label>テンプレート名</label>
                <input value={templateChoiceName} onChange={(e) => setTemplateChoiceName(e.target.value)} />
              </div>
              <div className="hero-actions">
                <button className="button primary" onClick={saveTemplateAndOpenMenu} disabled={saving}>
                  テンプレート化する
                </button>
                <button className="button" onClick={() => navigate(`/menus/${createdMenu.id}`)}>
                  しないで詳細へ
                </button>
              </div>
            </div>
          </section>
        )}

        {showTemplates && (
          <section className="panel template-panel">
            <div className="section-head" style={{ marginTop: 0 }}>
              <div>
                <h2>テンプレートを呼び出す</h2>
                <p className="section-note">チームで共有されている型をすぐに反映できます。</p>
              </div>
            </div>
            {templates.length === 0 && <div className="empty">保存済みテンプレートがありません。</div>}
            <div className="template-grid">
              {templates.map((template) => (
                <button className="feature-card compact-feature" key={template.id} onClick={() => applyTemplate(template)}>
                  <div className="feature-icon">T</div>
                  <div>
                    <div className="feature-title">{template.name}</div>
                    <p className="feature-text">{template.rows.length}メニュー / {template.bookmarkLabel}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {showTemplateCreate && (
          <section className="panel template-panel">
            <div className="field">
              <label>テンプレート名</label>
              <input value={templateName} onChange={(e) => setTemplateName(e.target.value)} placeholder="例: 投手強化メニュー" />
            </div>
            <button className="button dark" style={{ marginTop: 12 }} onClick={() => createTemplate()}>
              現在の内容をテンプレート保存
            </button>
          </section>
        )}

        <section className="detail-grid">
          <div className="record-card menu-builder">
            <div className="form-grid">
              <div className="field">
                <label>タイトル</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例: 朝練: 守備連携と打撃基礎" />
              </div>
              <div className="field">
                <label>日付</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="field">
                <label>場所</label>
                <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="例: 第一グラウンド" />
              </div>
              <div className="field">
                <label>対象</label>
                <input value={bookmarkLabel} onChange={(e) => setBookmarkLabel(e.target.value)} placeholder="例: 全体 / 投手 / 野手" />
              </div>
            </div>

            <div className="field" style={{ marginTop: 14 }}>
              <label>コメント</label>
              <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="集合時間、練習の狙い、注意事項など" />
            </div>

            <div className="section-head">
              <div>
                <h2>メニュー行</h2>
                <p className="section-note">開始時刻、メニュー名、メモを入力します。</p>
              </div>
              <button className="button subtle" onClick={addRow}>
                行を追加
              </button>
            </div>

            <div className="builder-rows">
              {rows.map((row, index) => (
                <div className="builder-row" key={`${row.id ?? "new"}_${index}`}>
                  <input type="time" value={row.startTime} onChange={(e) => updateRow(index, { startTime: e.target.value })} />
                  <input value={row.menuName} onChange={(e) => updateRow(index, { menuName: e.target.value })} placeholder="メニュー名" />
                  <input value={row.note} onChange={(e) => updateRow(index, { note: e.target.value })} placeholder="メモ" />
                  <button className="button subtle" onClick={() => removeRow(index)}>
                    削除
                  </button>
                </div>
              ))}
            </div>
          </div>

          <aside className="panel">
            <p className="eyebrow">TEMPLATE FIRST</p>
            <h2 className="title" style={{ fontSize: 24 }}>
              作るほど速くなる予定作成
            </h2>
            <p className="subtitle">
              よく使う練習メニューをテンプレート化しておくと、次回以降はボタンひとつで呼び出せます。
            </p>
            <div className="metrics">
              <div className="metric-card">
                <div className="metric-value">{validRows.length}</div>
                <div className="metric-label">入力済み行</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">{templates.length}</div>
                <div className="metric-label">テンプレート</div>
              </div>
              <div className="metric-card">
                <div className="metric-value">共有</div>
                <div className="metric-label">チーム利用</div>
              </div>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}

import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { apiUrl } from "../api";
import { isDateKey } from '../calendarDates';

type MenuRowInput = {
  id?: string;
  startTime: string;
  menuName: string;
  note: string;
  sessionId?: string | null;
  playerRecordCount?: number;
};

type Template = {
  id: string;
  name: string;
  title: string;
  location: string;
  practiceType?: string;
  bookmarkLabel: string;
  comment: string;
  rows: Array<MenuRowInput & { id: string; order: number }>;
};

type CreatedMenu = {
  id: string;
  title: string;
};

const targetLabelOptions = ["全体", "投手", "野手", "A班", "B班", "1年生", "2年生", "3年生", "4年生", "自主練"];
const practiceTypeOptions = ["通常練習", "朝練", "夜練", "自主練", "試合前", "ミーティング", "遠征"];

const blankRows: MenuRowInput[] = [
  { startTime: "16:30", menuName: "集合・ウォームアップ", note: "体操、キャッチボール" },
  { startTime: "16:50", menuName: "守備連携", note: "内外野の連係確認" },
  { startTime: "17:30", menuName: "打撃メニュー", note: "班ごとにローテーション" },
];

function getLocalDateString() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

function splitTargetLabels(value: string) {
  return value
    .split(/[、,／\/・\s]+/)
    .map((label) => label.trim())
    .filter(Boolean);
}

function joinTargetLabels(labels: string[]) {
  return labels.length > 0 ? labels.join(" / ") : "全体";
}

export default function MenuCreate() {
  const navigate = useNavigate();
  const { menuId } = useParams();
  const [params] = useSearchParams();
  const isEdit = Boolean(menuId);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(() => { const day = params.get('date'); return isDateKey(day) ? day : getLocalDateString(); });
  const [location, setLocation] = useState("");
  const [practiceType, setPracticeType] = useState("通常練習");
  const [targetLabels, setTargetLabels] = useState<string[]>(["全体"]);
  const [customTargetLabel, setCustomTargetLabel] = useState("");
  const [comment, setComment] = useState("");
  const [rows, setRows] = useState<MenuRowInput[]>(blankRows);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showTemplateCreate, setShowTemplateCreate] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [createdMenu, setCreatedMenu] = useState<CreatedMenu | null>(null);
  const [templateChoiceName, setTemplateChoiceName] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmedDeletedRowIds, setConfirmedDeletedRowIds] = useState<string[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(isEdit);
  const [menuLoaded, setMenuLoaded] = useState(!isEdit);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(apiUrl("/templates"))
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      })
      .then(setTemplates)
      .catch(() => setTemplates([]));
  }, []);

  useEffect(() => {
    if (!menuId) return;
    setLoadingMenu(true);
    setMenuLoaded(false);

    fetch(apiUrl(`/menus/${menuId}?t=${Date.now()}`), { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      })
      .then((menu) => {
        setMenuLoaded(true);
        setConfirmedDeletedRowIds([]);
        setTitle(menu.title);
        setDate(menu.date);
        setLocation(menu.location ?? "");
        setPracticeType(menu.practiceType ?? "通常練習");
        setTargetLabels(splitTargetLabels(menu.bookmarkLabel ?? "全体"));
        setComment(menu.comment ?? "");
        setRows(
          menu.rows.map((row: any) => ({
            id: row.id,
            startTime: row.startTime,
            menuName: row.menuName,
            note: row.note ?? "",
            sessionId: row.sessionId ?? null,
            playerRecordCount: row.playerRecordCount ?? 0,
          })),
        );
      })
      .catch((e) => setError(String(e)))
      .finally(() => setLoadingMenu(false));
  }, [menuId]);

  const validRows = useMemo(() => rows.filter((row) => row.startTime && row.menuName), [rows]);
  const bookmarkLabel = useMemo(() => joinTargetLabels(targetLabels), [targetLabels]);
  const hasRecordedRows = useMemo(() => rows.some((row) => row.sessionId || row.playerRecordCount), [rows]);

  function updateRow(index: number, patch: Partial<MenuRowInput>) {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function addRow() {
    setRows((prev) => [...prev, { startTime: "", menuName: "", note: "" }]);
  }

  function removeRow(index: number) {
    if (rows.length <= 1) return;
    const row = rows[index];
    if ((row.sessionId || row.playerRecordCount) && row.id) {
      if (!window.confirm(`「${row.menuName}」を削除すると、紐づく実施記録も削除されます。更新時に削除してよろしいですか？`)) return;
      setConfirmedDeletedRowIds(prev => [...prev, row.id!]);
    }
    setRows((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  }

  function toggleTargetLabel(label: string) {
    setTargetLabels((prev) => {
      if (label === "全体") return ["全体"];
      const exists = prev.includes(label);
      const base = prev.filter((item) => item !== "全体");
      const next = exists ? base.filter((item) => item !== label) : [...base, label];
      return next.length > 0 ? next : ["全体"];
    });
  }

  function addCustomTargetLabel() {
    const label = customTargetLabel.trim();
    if (!label) return;
    setTargetLabels((prev) => (prev.includes(label) ? prev : [...prev.filter((item) => item !== "全体"), label]));
    setCustomTargetLabel("");
  }

  function applyTemplate(template: Template) {
    setTitle((prev) => prev || template.title);
    setLocation(template.location);
    setPracticeType(template.practiceType || "通常練習");
    setTargetLabels(splitTargetLabels(template.bookmarkLabel || "全体"));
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

    const res = await fetch(apiUrl("/templates"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        title: title || name,
        location,
        practiceType,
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
    if (!isDateKey(date)) return "正しい日付を入力してください。";
    if (validRows.length === 0) return "メニュー行を1件以上入力してください。";
    if (rows.some(row => !row.startTime || !row.menuName.trim())) return "各メニュー行の開始時刻とメニュー名を入力してください。不要な行は削除してください。";
    return null;
  }

  async function submitMenu() {
    if (loadingMenu || !menuLoaded || saving || createdMenu) return;
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError(null);
    setStatus(null);

    try {
      const endpoint = isEdit ? apiUrl(`/menus/${menuId}`) : apiUrl("/menus");
      const res = await fetch(endpoint, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, date, location, practiceType, bookmarkLabel, comment, rows: validRows, confirmedDeletedRowIds }),
      });
      if (!res.ok) {
        const detail = await res.json().catch(() => null);
        throw new Error(detail?.message ?? `保存に失敗しました (HTTP ${res.status})`);
      }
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
      const saved = await createTemplate(templateChoiceName);
      if (saved) navigate(`/menus/${createdMenu.id}`);
    } catch (e) {
      setError(String(e));
    } finally {
      setSaving(false);
    }
  }

  async function saveStandaloneTemplate() {
    if (saving) return;
    const validationError = validate();
    if (validationError) { setError(validationError); return; }
    setSaving(true); setError(null);
    try { await createTemplate(); }
    catch (e) { setError(String(e)); }
    finally { setSaving(false); }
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
              <p className="eyebrow">PRACTICE PLAN</p>
              <h1 className="title">{isEdit ? "予定を編集" : "予定を作成"}</h1>
            </div>
          </div>
          <button className="button primary plan-save-button" onClick={submitMenu} disabled={saving || !menuLoaded}>
            {saving ? "保存中..." : isEdit ? "更新する" : "投稿する"}
          </button>
        </header>

        {error && <div className="empty plan-alert error">エラー: {error}</div>}
        {status && <div className="empty plan-alert success">{status}</div>}
        {isEdit && hasRecordedRows && (
          <div className="empty plan-alert warning">
            記録済みの行があります。時刻・名前・メモを変更しても実施記録は保持されます。行を削除すると、その行の実施記録も削除されます。
          </div>
        )}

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

        <section className="plan-command-panel">
          <div>
            <p className="eyebrow">TEMPLATE FIRST</p>
            <h2>よく使う練習をすぐ呼び出す</h2>
            <p>同じ練習メニューを毎回入力せず、テンプレートから予定を作成できます。</p>
          </div>
          <div className="plan-command-actions">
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
          </div>
        </section>

        {showTemplates && (
          <section className="panel template-panel">
            <div className="section-head" style={{ marginTop: 0 }}>
              <div>
                <h2>テンプレートを呼び出す</h2>
                <p className="section-note">保存済みの型を予定に反映できます。</p>
              </div>
            </div>
            {templates.length === 0 && <div className="empty">保存済みテンプレートがありません。</div>}
            <div className="template-grid">
              {templates.map((template) => (
                <button className="feature-card compact-feature" key={template.id} onClick={() => applyTemplate(template)}>
                  <div className="feature-icon">T</div>
                  <div>
                    <div className="feature-title">{template.name}</div>
                    <p className="feature-text">
                      {template.rows.length}メニュー / {template.bookmarkLabel}
                    </p>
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
            <button className="button dark" style={{ marginTop: 12 }} disabled={saving} onClick={() => void saveStandaloneTemplate()}>
              現在の内容をテンプレート保存
            </button>
          </section>
        )}

        <section className="plan-layout">
          <div className="record-card menu-builder plan-builder-card">
            <div className="plan-form-grid">
              <div className="field">
                <label>タイトル</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例: 夕練: 守備連携と打撃基礎" />
              </div>
              <div className="field">
                <label>日付</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="field">
                <label>種別</label>
                <div className="target-chip-grid type-chip-grid">
                  {practiceTypeOptions.map((type) => (
                    <button
                      className={`target-chip ${practiceType === type ? "selected" : ""}`}
                      key={type}
                      type="button"
                      onClick={() => setPracticeType(type)}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <label>場所</label>
                <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="例: 第1グラウンド" />
              </div>
              <div className="field">
                <label>対象</label>
                <div className="target-chip-grid">
                  {[...new Set([...targetLabelOptions, ...targetLabels])].map((label) => (
                    <button
                      className={`target-chip ${targetLabels.includes(label) ? "selected" : ""}`}
                      key={label}
                      type="button"
                      onClick={() => toggleTargetLabel(label)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="target-custom-row">
                  <input
                    value={customTargetLabel}
                    onChange={(e) => setCustomTargetLabel(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustomTargetLabel();
                      }
                    }}
                    placeholder="自由ラベルを追加"
                  />
                  <button className="button subtle" type="button" onClick={addCustomTargetLabel}>
                    追加
                  </button>
                </div>
                <p className="section-note">選択中: {bookmarkLabel}</p>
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
                <div className="builder-row plan-builder-row" key={`${row.id ?? "new"}_${index}`}>
                  <input type="time" value={row.startTime} onChange={(e) => updateRow(index, { startTime: e.target.value })} />
                  <input value={row.menuName} onChange={(e) => updateRow(index, { menuName: e.target.value })} placeholder="メニュー名" />
                  <input value={row.note} onChange={(e) => updateRow(index, { note: e.target.value })} placeholder="メモ" />
                  <button className="button subtle" disabled={rows.length <= 1} onClick={() => removeRow(index)}>
                    削除
                  </button>
                </div>
              ))}
            </div>
          </div>

          <aside className="panel plan-summary">
            <p className="eyebrow">PLAN SUMMARY</p>
            <h2>投稿前チェック</h2>
            <div className="summary-list">
              <div>
                <span>入力済みメニュー</span>
                <strong>{validRows.length}件</strong>
              </div>
              <div>
                <span>テンプレート</span>
                <strong>{templates.length}件</strong>
              </div>
              <div>
                <span>種別</span>
                <strong>{practiceType}</strong>
              </div>
              <div>
                <span>対象</span>
                <strong>{bookmarkLabel || "未設定"}</strong>
              </div>
            </div>
            <button className="button primary" onClick={submitMenu} disabled={saving || !menuLoaded}>
              {saving ? "保存中..." : isEdit ? "更新する" : "投稿する"}
            </button>
            <p className="section-note">投稿後、テンプレート化するかを選べます。</p>
          </aside>
        </section>
      </div>
    </main>
  );
}

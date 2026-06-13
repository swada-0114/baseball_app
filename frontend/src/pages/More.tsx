import { useNavigate } from "react-router-dom";

const groups = [
  {
    title: "チーム管理",
    items: ["チームを作成", "チームに参加", "メンバー招待", "チームから脱退"],
  },
  {
    title: "プラン・課金",
    items: ["現在のプラン", "有料プランを見る", "請求情報", "利用上限"],
  },
  {
    title: "運用設定",
    items: ["テーマカラー", "チームポリシー", "権限設定", "データ出力"],
  },
];

export default function More() {
  const navigate = useNavigate();

  return (
    <main className="app-shell">
      <div className="page">
        <header className="topbar">
          <div className="brand">
            <button className="button subtle" onClick={() => navigate(-1)}>
              戻る
            </button>
            <div>
              <p className="eyebrow">SETTINGS</p>
              <h1 className="title">設定・チーム管理</h1>
            </div>
          </div>
        </header>

        <section className="more-grid">
          {groups.map((group) => (
            <div className="panel" key={group.title}>
              <h2 style={{ marginTop: 0 }}>{group.title}</h2>
              <div className="more-list">
                {group.items.map((item) => (
                  <button className="more-row" key={item}>
                    <span>{item}</span>
                    <span className="tag">準備中</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}

import { useNavigate } from "react-router-dom";

const groups = [
  {
    title: "チーム運営",
    items: ["チーム設定", "テーマカラー", "チームポリシー", "データ出力"],
  },
  {
    title: "分析",
    items: ["練習量ランキング", "チーム別ランキング", "選手別レポート", "月次サマリー"],
  },
  {
    title: "専門記録",
    items: ["筋トレ記録", "投手コンディション", "打撃ログ", "出欠管理"],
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
              <p className="eyebrow">MORE FEATURES</p>
              <h1 className="title">その他の機能</h1>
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

import { useNavigate } from 'react-router-dom';
import PracticeAnalytics from '../components/PracticeAnalytics';

export default function Analytics() {
  const navigate = useNavigate();
  return <main className="app-shell plan-page-shell"><div className="page">
    <header className="topbar"><div className="brand"><button className="button subtle" onClick={() => navigate('/')}>ホーム</button><div><p className="eyebrow">PRACTICE ANALYTICS</p><h1 className="title">練習量分析</h1></div></div></header>
    <PracticeAnalytics />
  </div></main>;
}

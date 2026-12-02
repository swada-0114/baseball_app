import { CalendarDays, List } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import './ScheduleViews.css';

export default function ScheduleViews() {
  return <nav className="schedule-views" aria-label="予定の表示切り替え">
    <NavLink to="/calendar" className={({ isActive }) => isActive ? 'active' : ''}><CalendarDays size={18} aria-hidden="true" />カレンダー</NavLink>
    <NavLink to="/menus" end className={({ isActive }) => isActive ? 'active' : ''}><List size={18} aria-hidden="true" />一覧</NavLink>
  </nav>;
}

import { BrowserRouter, Routes, Route } from "react-router-dom";
import { lazy, Suspense } from "react";

import Home from "./pages/Home";
import MenuDetailPage from "./pages/MenuDetail";
import RowSessionDetailPage from "./pages/RowSessionDetail";
import MenuPrint from "./pages/MenuPrint";
import More from "./pages/More";
import MenuCreate from "./pages/MenuCreate";
import MenuList from "./pages/MenuList";
import Players from "./pages/Players";
import PlayerRecordHistory from "./pages/PlayerRecords";
import Calendar from "./pages/Calendar";
const Analytics = lazy(() => import("./pages/Analytics"));
const PlayerDetail = lazy(() => import("./pages/PlayerDetail"));

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="empty" role="status">読み込み中...</div>}><Routes>
        <Route path="/" element={<Home />} />
        <Route path="/players" element={<Players />} />
        <Route path="/players/:playerId" element={<PlayerDetail />} />
        <Route path="/players/:playerId/records" element={<PlayerRecordHistory />} />
        <Route path="/menus" element={<MenuList />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/menus/new" element={<MenuCreate />} />
        <Route path="/menus/:menuId/edit" element={<MenuCreate />} />
        <Route path="/menus/:menuId" element={<MenuDetailPage />} />
        <Route path="/menus/:menuId/print" element={<MenuPrint />} />
        <Route path="/rows/:rowId/session" element={<RowSessionDetailPage />} />
        <Route path="/more" element={<More />} />
        <Route path="*" element={<div style={{ padding: 16 }}>Not Found</div>} />
      </Routes></Suspense>
    </BrowserRouter>
  );
}

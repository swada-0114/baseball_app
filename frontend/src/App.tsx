import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import MenuDetailPage from "./pages/MenuDetail";
import RowSessionDetailPage from "./pages/RowSessionDetail";
import MenuPrint from "./pages/MenuPrint";
import More from "./pages/More";
import MenuCreate from "./pages/MenuCreate";
import MenuList from "./pages/MenuList";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/menus" element={<MenuList />} />
        <Route path="/menus/new" element={<MenuCreate />} />
        <Route path="/menus/:menuId/edit" element={<MenuCreate />} />
        <Route path="/menus/:menuId" element={<MenuDetailPage />} />
        <Route path="/menus/:menuId/print" element={<MenuPrint />} />
        <Route path="/rows/:rowId/session" element={<RowSessionDetailPage />} />
        <Route path="/more" element={<More />} />
        <Route path="*" element={<div style={{ padding: 16 }}>Not Found</div>} />
      </Routes>
    </BrowserRouter>
  );
}

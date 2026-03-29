import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import RawMaterials from "./pages/RawMaterials";
import Products from "./pages/Products";
import logo from "./assets/logo.jpeg";

export default function App() {
  return (
    <BrowserRouter>
      <nav>
        <NavLink to="/" className="brand">
          <img src={logo} alt="Paras Crop Health Logo" className="brand-logo" />
          PARAS CROP HEALTH
        </NavLink>
        <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>Dashboard</NavLink>
        <NavLink to="/raw-materials" className={({ isActive }) => (isActive ? "active" : "")}>Raw Materials</NavLink>
        <NavLink to="/products" className={({ isActive }) => (isActive ? "active" : "")}>Products</NavLink>
      </nav>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/raw-materials" element={<RawMaterials />} />
        <Route path="/products" element={<Products />} />
      </Routes>
    </BrowserRouter>
  );
}

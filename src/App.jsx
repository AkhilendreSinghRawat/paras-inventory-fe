import { BrowserRouter, Routes, Route, NavLink } from "react-router-dom";
import RawMaterials from "./pages/RawMaterials";
import Products from "./pages/Products";

export default function App() {
  return (
    <BrowserRouter>
      <nav>
        <NavLink to="/" className="brand">Pesticide Factory</NavLink>
        <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>Raw Materials</NavLink>
        <NavLink to="/products" className={({ isActive }) => (isActive ? "active" : "")}>Products</NavLink>
      </nav>
      <Routes>
        <Route path="/" element={<RawMaterials />} />
        <Route path="/products" element={<Products />} />
      </Routes>
    </BrowserRouter>
  );
}

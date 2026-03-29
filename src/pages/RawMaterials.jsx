import { useEffect, useState } from "react";
import axios from "axios";

const UNITS = ["kg", "g", "L", "mL", "ton", "pcs"];

export default function RawMaterials() {
  const [materials, setMaterials] = useState([]);
  const [form, setForm] = useState({ name: "", unit: "kg", quantity: "", supplier: "" });
  const [error, setError] = useState("");

  const load = () => axios.get("/api/raw-materials").then((r) => setMaterials(r.data));

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name || !form.quantity) { setError("Name and quantity are required."); return; }
    try {
      await axios.post("/api/raw-materials", form);
      setForm({ name: "", unit: "kg", quantity: "", supplier: "" });
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to add material.");
    }
  };

  const handleDelete = async (id) => {
    await axios.delete(`/api/raw-materials/${id}`);
    load();
  };

  return (
    <div className="page">
      <h1>Raw Materials</h1>

      <div className="card">
        <h2>Add Raw Material</h2>
        <form onSubmit={handleSubmit}>
          <input
            placeholder="Material name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <input
            type="number"
            placeholder="Quantity"
            min="0"
            step="any"
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
          />
          <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
            {UNITS.map((u) => <option key={u}>{u}</option>)}
          </select>
          <input
            placeholder="Supplier (optional)"
            value={form.supplier}
            onChange={(e) => setForm({ ...form, supplier: e.target.value })}
          />
          <button type="submit" className="btn-primary">Add</button>
        </form>
        {error && <p className="error">{error}</p>}
      </div>

      <div className="card">
        {materials.length === 0 ? (
          <p className="empty">No raw materials yet. Add one above.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Quantity</th>
                <th>Unit</th>
                <th>Supplier</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {materials.map((m) => (
                <tr key={m.id}>
                  <td>{m.name}</td>
                  <td>{m.quantity}</td>
                  <td>{m.unit}</td>
                  <td>{m.supplier || "—"}</td>
                  <td>
                    <button className="btn-danger" onClick={() => handleDelete(m.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import axios from "axios";

export default function Products() {
  const [products, setProducts] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [form, setForm] = useState({ name: "", description: "" });
  const [selectedMaterials, setSelectedMaterials] = useState([]);
  const [error, setError] = useState("");

  const load = () => {
    axios.get("/api/products").then((r) => setProducts(r.data));
    axios.get("/api/raw-materials").then((r) => setMaterials(r.data));
  };

  useEffect(() => { load(); }, []);

  const addMaterialRow = () => {
    if (materials.length === 0) return;
    setSelectedMaterials([...selectedMaterials, { materialId: materials[0].id, quantity: "" }]);
  };

  const updateMaterialRow = (index, field, value) => {
    const updated = [...selectedMaterials];
    updated[index] = { ...updated[index], [field]: value };
    setSelectedMaterials(updated);
  };

  const removeMaterialRow = (index) => {
    setSelectedMaterials(selectedMaterials.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.name) { setError("Product name is required."); return; }
    if (selectedMaterials.length === 0) { setError("Add at least one raw material."); return; }
    if (selectedMaterials.some((m) => !m.quantity)) { setError("All selected materials need a quantity."); return; }

    const payload = {
      ...form,
      rawMaterials: selectedMaterials.map((sm) => {
        const mat = materials.find((m) => m.id === sm.materialId);
        return { materialId: sm.materialId, materialName: mat.name, quantity: Number(sm.quantity), unit: mat.unit };
      }),
    };

    try {
      await axios.post("/api/products", payload);
      setForm({ name: "", description: "" });
      setSelectedMaterials([]);
      load();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to create product.");
    }
  };

  const handleDelete = async (id) => {
    await axios.delete(`/api/products/${id}`);
    load();
  };

  return (
    <div className="page">
      <h1>Products</h1>

      <div className="card">
        <h2>Create Product</h2>
        <form onSubmit={handleSubmit} style={{ flexDirection: "column", alignItems: "flex-start" }}>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <input
              placeholder="Product name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <input
              placeholder="Description (optional)"
              style={{ width: "260px" }}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div style={{ width: "100%", marginTop: "0.75rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
              <span style={{ fontSize: "0.85rem", color: "#4a5568", fontWeight: 600 }}>Raw Materials</span>
              <button type="button" className="btn-secondary" style={{ fontSize: "0.8rem", padding: "0.3rem 0.75rem" }} onClick={addMaterialRow} disabled={materials.length === 0}>
                + Add Material
              </button>
              {materials.length === 0 && <span style={{ fontSize: "0.8rem", color: "#a0aec0" }}>Add raw materials first</span>}
            </div>

            {selectedMaterials.map((row, i) => (
              <div key={i} className="material-row">
                <select value={row.materialId} onChange={(e) => updateMaterialRow(i, "materialId", e.target.value)}>
                  {materials.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>)}
                </select>
                <input
                  type="number"
                  placeholder="Qty"
                  min="0"
                  step="any"
                  value={row.quantity}
                  onChange={(e) => updateMaterialRow(i, "quantity", e.target.value)}
                />
                <button type="button" className="btn-danger" onClick={() => removeMaterialRow(i)}>Remove</button>
              </div>
            ))}
          </div>

          <button type="submit" className="btn-primary" style={{ marginTop: "0.75rem" }}>Create Product</button>
        </form>
        {error && <p className="error">{error}</p>}
      </div>

      <div className="card">
        {products.length === 0 ? (
          <p className="empty">No products yet. Create one above.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Raw Materials</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.description || "—"}</td>
                  <td>
                    {p.rawMaterials.map((m, i) => (
                      <span key={i} className="tag">{m.materialName}: {m.quantity} {m.unit}</span>
                    ))}
                  </td>
                  <td>
                    <button className="btn-danger" onClick={() => handleDelete(p.id)}>Delete</button>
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

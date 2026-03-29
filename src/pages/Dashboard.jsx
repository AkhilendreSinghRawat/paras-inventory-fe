import { useEffect, useState, useCallback } from "react";
import axios from "axios";

let _nextId = 1;
const nextId = () => String(_nextId++);

// Pure feasibility simulation — processes items in order, mutates working state
function simulateFeasibility(items, rawMaterials, products) {
  const matStock = {};
  rawMaterials.forEach((m) => (matStock[m.id] = m.quantity));
  const prodStock = {};
  products.forEach((p) => (prodStock[p.id] = p.stock || 0));

  return items.map((item) => {
    const product = products.find((p) => p.id === item.productId);
    if (!product) return { ...item, feasible: false, reason: "Product not found" };
    const qty = Number(item.quantity) || 0;
    if (qty <= 0) return { ...item, feasible: null, reason: "" }; // incomplete

    if (item.type === "dispatch") {
      const available = prodStock[item.productId];
      if (available >= qty) {
        prodStock[item.productId] -= qty;
        return { ...item, feasible: true };
      }
      return { ...item, feasible: false, reason: `Only ${available} unit(s) in stock` };
    }

    if (item.type === "produce") {
      const shortages = [];
      product.rawMaterials.forEach((rm) => {
        const needed = rm.quantity * qty;
        const available = matStock[rm.materialId] ?? 0;
        if (available < needed) shortages.push({ name: rm.materialName, needed, available, unit: rm.unit });
      });
      if (shortages.length > 0) return { ...item, feasible: false, shortages };
      product.rawMaterials.forEach((rm) => { matStock[rm.materialId] -= rm.quantity * qty; });
      prodStock[item.productId] = (prodStock[item.productId] || 0) + qty;
      return { ...item, feasible: true };
    }

    return { ...item, feasible: false, reason: "Unknown type" };
  });
}

function StatCard({ label, value, sub, color }) {
  return (
    <div className="stat-card" style={{ borderTop: `3px solid ${color}` }}>
      <div className="stat-value" style={{ color }}>{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

function FeasibilityBadge({ item }) {
  if (item.feasible === null || !item.quantity) return <span className="badge badge-gray">—</span>;
  if (item.feasible) return <span className="badge badge-green">Ready</span>;
  if (item.shortages?.length) {
    return (
      <span className="badge badge-red" title={item.shortages.map((s) => `${s.name}: need ${s.needed} ${s.unit}, have ${s.available}`).join(" | ")}>
        Short ({item.shortages.length}) ⓘ
      </span>
    );
  }
  return <span className="badge badge-red" title={item.reason}>No Stock ⓘ</span>;
}

export default function Dashboard() {
  const [rawMaterials, setRawMaterials] = useState([]);
  const [products, setProducts] = useState([]);
  const [staging, setStaging] = useState([]); // { id, type, productId, quantity }
  const [checked, setChecked] = useState([]);
  const [executing, setExecuting] = useState(false);
  const [execResult, setExecResult] = useState(null);
  const [restockId, setRestockId] = useState(null);
  const [restockQty, setRestockQty] = useState("");

  const load = useCallback(() => {
    Promise.all([
      axios.get("/api/raw-materials"),
      axios.get("/api/products"),
    ]).then(([rm, pr]) => {
      setRawMaterials(rm.data);
      setProducts(pr.data);
    });
  }, []);

  useEffect(() => { load(); }, [load]);

  // Re-check feasibility whenever staging, materials, or products change
  useEffect(() => {
    if (staging.length === 0) { setChecked([]); return; }
    setChecked(simulateFeasibility(staging, rawMaterials, products));
  }, [staging, rawMaterials, products]);

  const addRow = (type) => {
    if (products.length === 0) return;
    setStaging((prev) => [...prev, { id: nextId(), type, productId: products[0].id, quantity: "" }]);
    setExecResult(null);
  };

  const updateRow = (id, field, value) => {
    setStaging((prev) => prev.map((r) => r.id === id ? { ...r, [field]: value } : r));
    setExecResult(null);
  };

  const removeRow = (id) => setStaging((prev) => prev.filter((r) => r.id !== id));

  const feasibleCount = checked.filter((c) => c.feasible === true).length;

  const execute = async () => {
    const toCommit = staging.filter((_, i) => checked[i]?.feasible === true);
    if (toCommit.length === 0) return;
    setExecuting(true);
    setExecResult(null);
    try {
      const { data } = await axios.post("/api/inventory/commit", { items: toCommit });
      const applied = data.results.filter((r) => r.feasible).length;
      setExecResult({ success: true, message: `${applied} item(s) executed successfully.` });
      setStaging((prev) => prev.filter((_, i) => checked[i]?.feasible !== true));
      load();
    } catch {
      setExecResult({ success: false, message: "Execution failed. Please try again." });
    } finally {
      setExecuting(false);
    }
  };

  const saveRestock = async (id) => {
    const qty = Number(restockQty);
    if (isNaN(qty) || qty < 0) return;
    await axios.patch(`/api/raw-materials/${id}`, { quantity: qty });
    setRestockId(null);
    setRestockQty("");
    load();
  };

  // Stats
  const lowMaterials = rawMaterials.filter((m) => m.quantity === 0);
  const inStockProducts = products.filter((p) => (p.stock || 0) > 0);

  return (
    <div className="page">
      <h1>Dashboard</h1>

      {/* Stats */}
      <div className="stats-row">
        <StatCard label="Raw Material Types" value={rawMaterials.length} color="#2d6a4f" />
        <StatCard label="Product Types" value={products.length} color="#2b6cb0" />
        <StatCard label="In-Stock Products" value={inStockProducts.length} sub={inStockProducts.map((p) => `${p.name}: ${p.stock}`).join(", ") || null} color="#6b46c1" />
        <StatCard label="Empty Materials" value={lowMaterials.length} sub={lowMaterials.map((m) => m.name).join(", ") || null} color={lowMaterials.length > 0 ? "#c53030" : "#718096"} />
      </div>

      {/* Staging list */}
      <div className="card">
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem", flexWrap: "wrap" }}>
          <h2 style={{ margin: 0, flex: 1 }}>Plan & Execute</h2>
          <button className="btn-produce" onClick={() => addRow("produce")} disabled={products.length === 0}>+ Produce</button>
          <button className="btn-dispatch" onClick={() => addRow("dispatch")} disabled={products.length === 0}>+ Dispatch</button>
          {products.length === 0 && <span style={{ fontSize: "0.8rem", color: "#a0aec0" }}>Create products first</span>}
        </div>

        {staging.length === 0 ? (
          <p className="empty">Add items above to plan a production or dispatch run.</p>
        ) : (
          <>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Action</th>
                  <th>Product</th>
                  <th>Qty</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {staging.map((row, i) => {
                  const result = checked[i];
                  return (
                    <tr key={row.id}>
                      <td style={{ color: "#a0aec0", width: 30 }}>{i + 1}</td>
                      <td>
                        <span className={`action-badge ${row.type}`}>{row.type === "produce" ? "Produce" : "Dispatch"}</span>
                      </td>
                      <td>
                        <select value={row.productId} onChange={(e) => updateRow(row.id, "productId", e.target.value)}>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>{p.name} {row.type === "dispatch" ? `(stock: ${p.stock || 0})` : ""}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          min="1"
                          placeholder="Qty"
                          value={row.quantity}
                          onChange={(e) => updateRow(row.id, "quantity", e.target.value)}
                          style={{ width: 80 }}
                        />
                      </td>
                      <td>{result && <FeasibilityBadge item={result} />}</td>
                      <td><button className="btn-danger" onClick={() => removeRow(row.id)}>×</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div style={{ marginTop: "1rem", display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
              <button
                className="btn-primary"
                onClick={execute}
                disabled={executing || feasibleCount === 0}
              >
                {executing ? "Executing…" : `Execute ${feasibleCount} Item${feasibleCount !== 1 ? "s" : ""}`}
              </button>
              <button className="btn-secondary" onClick={() => { setStaging([]); setExecResult(null); }}>Clear All</button>
              {feasibleCount < staging.length && (
                <span style={{ fontSize: "0.85rem", color: "#c53030" }}>
                  {staging.length - feasibleCount} item(s) infeasible — only feasible items will execute
                </span>
              )}
              {execResult && (
                <span style={{ fontSize: "0.85rem", color: execResult.success ? "#2d6a4f" : "#c53030", fontWeight: 500 }}>
                  {execResult.message}
                </span>
              )}
            </div>
          </>
        )}
      </div>

      {/* Raw Material Stocks */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
        <div className="card">
          <h2>Raw Material Stock</h2>
          {rawMaterials.length === 0 ? (
            <p className="empty">No raw materials.</p>
          ) : (
            <table>
              <thead>
                <tr><th>Material</th><th>Stock</th><th>Unit</th><th></th></tr>
              </thead>
              <tbody>
                {rawMaterials.map((m) => (
                  <tr key={m.id}>
                    <td>{m.name}</td>
                    <td>
                      {restockId === m.id ? (
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={restockQty}
                          onChange={(e) => setRestockQty(e.target.value)}
                          style={{ width: 80 }}
                          autoFocus
                        />
                      ) : (
                        <span style={{ color: m.quantity === 0 ? "#c53030" : "inherit", fontWeight: m.quantity === 0 ? 600 : 400 }}>
                          {m.quantity}
                        </span>
                      )}
                    </td>
                    <td>{m.unit}</td>
                    <td>
                      {restockId === m.id ? (
                        <div style={{ display: "flex", gap: "0.25rem" }}>
                          <button className="btn-primary" style={{ fontSize: "0.75rem", padding: "0.2rem 0.5rem" }} onClick={() => saveRestock(m.id)}>Save</button>
                          <button className="btn-secondary" style={{ fontSize: "0.75rem", padding: "0.2rem 0.5rem" }} onClick={() => { setRestockId(null); setRestockQty(""); }}>Cancel</button>
                        </div>
                      ) : (
                        <button className="btn-secondary" style={{ fontSize: "0.75rem", padding: "0.2rem 0.5rem" }} onClick={() => { setRestockId(m.id); setRestockQty(String(m.quantity)); }}>Edit</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h2>Product Stock</h2>
          {products.length === 0 ? (
            <p className="empty">No products.</p>
          ) : (
            <table>
              <thead>
                <tr><th>Product</th><th>In Stock</th></tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>
                      <span style={{ color: (p.stock || 0) === 0 ? "#a0aec0" : "#2d6a4f", fontWeight: 600 }}>
                        {p.stock || 0}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

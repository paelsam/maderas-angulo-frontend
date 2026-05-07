import { useCallback, useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Plus, Edit2, Trash2, X, Lock } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { inventoryAPI } from "@/services/inventory";
import { quotationsAPI } from "@/services/quotations";
import { usersAPI } from "@/services/users";
import { adminAPI } from "@/services/admin";

const fmt = (n) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(n);

function Modal({ title, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-[1000] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-border rounded-2xl shadow-xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="font-display font-bold text-xl text-text">{title}</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm btn-icon"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Dashboard({ notify }) {
  const [metrics, setMetrics] = useState(null);
  const [monthly, setMonthly] = useState([]);

  useEffect(() => {
    adminAPI
      .metrics()
      .then(setMetrics)
      .catch(() => notify("No se pudieron cargar las métricas", "error"));
    adminAPI
      .costs()
      .then((d) => setMonthly(d.monthly || []))
      .catch(() => {});
  }, [notify]);

  if (!metrics)
    return (
      <div className="p-8 text-text-subtle">Cargando métricas…</div>
    );

  const cards = [
    {
      label: "Ingresos Totales",
      value: fmt(metrics.total_revenue || 0),
      sub: "cotizaciones",
    },
    {
      label: "Cotizaciones Activas",
      value: metrics.active_quotations ?? "–",
      sub: "vigentes",
    },
    {
      label: "Piezas en Stock",
      value: metrics.total_pieces ?? "–",
      sub: "unidades",
    },
    {
      label: "Utilidad Estimada",
      value: fmt((metrics.total_revenue || 0) * 0.35), 
      sub: "margen ~35%",
    },
  ];

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {cards.map((m) => (
          <div
            key={m.label}
            className="bg-white border border-border rounded-2xl p-5 shadow-sm"
          >
            <div className="text-xs uppercase tracking-wide text-text-muted">
              {m.label}
            </div>
            <div className="font-display font-black text-2xl md:text-3xl text-primary mt-1">
              {m.value}
            </div>
            <div className="text-xs text-text-subtle mt-1">{m.sub}</div>
          </div>
        ))}
      </div>
      {monthly.length > 0 && (
        <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
          <div className="font-display font-bold text-lg text-text mb-4">
            Ingresos vs Costos
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={monthly}>
              <XAxis
                dataKey="mes"
                stroke="#8a9a91"
                tick={{ fill: "#5a6b62", fontSize: 12 }}
              />
              <YAxis
                stroke="#8a9a91"
                tick={{ fill: "#5a6b62", fontSize: 11 }}
                tickFormatter={(v) => "$" + (v / 1000000).toFixed(1) + "M"}
              />
              <Tooltip
                formatter={(v) => fmt(v)}
                contentStyle={{
                  background: "#ffffff",
                  border: "1px solid #d4e8dc",
                  borderRadius: 8,
                  color: "#1f2e26",
                }}
              />
              <Bar dataKey="ingresos" fill="#425f52" radius={[4, 4, 0, 0]} />
              <Bar dataKey="costos" fill="#88694d" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </>
  );
}

function DataTableShell({ title, count, action, children }) {
  return (
    <div className="bg-white border border-border rounded-2xl shadow-sm overflow-hidden">
      <div className="flex flex-wrap justify-between items-center gap-3 px-5 py-4 border-b border-border bg-surface-2">
        <span className="font-display font-bold text-text">
          {title} ({count})
        </span>
        {action}
      </div>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

function InventoryTab({ notify, woodTypes }) {
  const [inventory, setInventory] = useState([]);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    wood_type_id: "",
    largo_m: "",
    ancho_m: "",
    alto_m: "",
    quantity: "",
    unit_price: "",
  });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setInventory(
        await inventoryAPI.listPieces({ in_stock: false, limit: 200 }),
      );
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => {
    setForm({
      wood_type_id: woodTypes[0]?.id || "",
      largo_m: "",
      ancho_m: "",
      alto_m: "",
      quantity: "",
      unit_price: "",
    });
    setEditing(null);
    setModal(true);
  };
  const openEdit = (item) => {
    setForm({
      wood_type_id: item.wood_type_id,
      largo_m: item.largo_m,
      ancho_m: item.ancho_m,
      alto_m: item.alto_m,
      quantity: item.quantity,
      unit_price: item.unit_price,
    });
    setEditing(item.id);
    setModal(true);
  };

  const save = async () => {
    try {
      const payload = {
        wood_type_id: Number(form.wood_type_id),
        largo_m: parseFloat(form.largo_m),
        ancho_m: parseFloat(form.ancho_m),
        alto_m: parseFloat(form.alto_m),
        quantity: parseInt(form.quantity),
        unit_price: parseFloat(form.unit_price),
      };
      if (editing) {
        await inventoryAPI.updatePiece(editing, payload);
        notify("Pieza actualizada");
      } else {
        await inventoryAPI.createPiece(payload);
        notify("Pieza registrada");
      }
      setModal(false);
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const del = async (id) => {
    try {
      await inventoryAPI.deletePiece(id);
      notify("Pieza eliminada", "info");
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const fields = [
    ["wood_type_id", "Tipo de Madera", "select"],
    ["largo_m", "Largo (m)", "number"],
    ["ancho_m", "Ancho (m)", "number"],
    ["alto_m", "Alto (m)", "number"],
    ["quantity", "Cantidad", "number"],
    ["unit_price", "Precio Unitario", "number"],
  ];

  return (
    <>
      {modal && (
        <Modal
          title={editing ? "Editar Pieza" : "Registrar Pieza"}
          onClose={() => setModal(false)}
        >
          {fields.map(([f, label, type]) => (
            <div className="form-group" key={f}>
              <label className="form-label">{label}</label>
              {type === "select" ? (
                <select
                  className="form-input"
                  value={form[f]}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, [f]: Number(e.target.value) }))
                  }
                >
                  {woodTypes.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={type}
                  className="form-input"
                  value={form[f]}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, [f]: e.target.value }))
                  }
                />
              )}
            </div>
          ))}
          <div className="flex justify-end gap-2 mt-4">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setModal(false)}
            >
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" onClick={save}>
              Guardar
            </button>
          </div>
        </Modal>
      )}
      <DataTableShell
        title="Inventario"
        count={inventory.length}
        action={
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={openNew}
          >
            <Plus size={14} /> Nueva Pieza
          </button>
        }
      >
        {loading ? (
          <div className="p-8 text-text-subtle">Cargando…</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-text-muted text-xs uppercase tracking-wide">
              <tr>
                <th className="px-4 py-2 text-left font-semibold">Tipo</th>
                <th className="px-4 py-2 text-left font-semibold">Largo</th>
                <th className="px-4 py-2 text-left font-semibold">Ancho</th>
                <th className="px-4 py-2 text-left font-semibold">Alto</th>
                <th className="px-4 py-2 text-left font-semibold">Cant.</th>
                <th className="px-4 py-2 text-left font-semibold">
                  Precio Unit.
                </th>
                <th className="px-4 py-2 text-left font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {inventory.map((item) => {
                const wt =
                  woodTypes.find((w) => w.id === item.wood_type_id) ||
                  item.wood_type ||
                  {};
                return (
                  <tr key={item.id} className="hover:bg-surface-2/50">
                    <td className="px-4 py-2">🪵 {wt.name}</td>
                    <td className="px-4 py-2">{item.largo_m}m</td>
                    <td className="px-4 py-2">{item.ancho_m}m</td>
                    <td className="px-4 py-2">{item.alto_m}m</td>
                    <td className="px-4 py-2">
                      <span
                        className={
                          "badge " +
                          (item.quantity > 50
                            ? "badge-success"
                            : item.quantity > 10
                              ? "badge-warning"
                              : "badge-danger")
                        }
                      >
                        {item.quantity}
                      </span>
                    </td>
                    <td className="px-4 py-2 font-semibold">
                      {fmt(item.unit_price)}
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm btn-icon"
                          onClick={() => openEdit(item)}
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm btn-icon"
                          onClick={() => del(item.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </DataTableShell>
    </>
  );
}

function WoodTypesTab({ notify, woodTypes, reloadWoodTypes }) {
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: "",
    category: "larga",
    price_per_m3: "",
    description: "",
  });

  const openNew = () => {
    setForm({ name: "", category: "larga", price_per_m3: "", description: "" });
    setEditing(null);
    setModal(true);
  };
  const openEdit = (wt) => {
    setForm({
      name: wt.name,
      category: wt.category,
      price_per_m3: wt.price_per_m3,
      description: wt.description || "",
    });
    setEditing(wt.id);
    setModal(true);
  };

  const save = async () => {
    try {
      const payload = {
        name: form.name,
        category: form.category,
        price_per_m3: parseFloat(form.price_per_m3),
        description: form.description || undefined,
      };
      if (editing) {
        await inventoryAPI.updateWoodType(editing, payload);
        notify("Tipo de madera actualizado");
      } else {
        await inventoryAPI.createWoodType(payload);
        notify("Tipo de madera registrado");
      }
      setModal(false);
      reloadWoodTypes();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const del = async (id) => {
    try {
      await inventoryAPI.deleteWoodType(id);
      notify("Tipo eliminado", "info");
      reloadWoodTypes();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const CAT = {
    larga: "Madera Larga",
    corta: "Madera Corta",
    pedido: "Por Pedido",
  };

  return (
    <>
      {modal && (
        <Modal
          title={editing ? "Editar Tipo" : "Nuevo Tipo de Madera"}
          onClose={() => setModal(false)}
        >
          {[
            ["name", "Nombre", "text"],
            ["description", "Descripción", "text"],
          ].map(([f, label, t]) => (
            <div className="form-group" key={f}>
              <label className="form-label">{label}</label>
              <input
                type={t}
                className="form-input"
                value={form[f]}
                onChange={(e) =>
                  setForm((p) => ({ ...p, [f]: e.target.value }))
                }
              />
            </div>
          ))}
          <div className="form-group">
            <label className="form-label">Categoría</label>
            <select
              className="form-input"
              value={form.category}
              onChange={(e) =>
                setForm((p) => ({ ...p, category: e.target.value }))
              }
            >
              <option value="larga">Madera Larga</option>
              <option value="corta">Madera Corta</option>
              <option value="pedido">Por Pedido</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Precio por m³</label>
            <input
              type="number"
              className="form-input"
              value={form.price_per_m3}
              onChange={(e) =>
                setForm((p) => ({ ...p, price_per_m3: e.target.value }))
              }
            />
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setModal(false)}
            >
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" onClick={save}>
              Guardar
            </button>
          </div>
        </Modal>
      )}
      <DataTableShell
        title="Tipos de Madera"
        count={woodTypes.length}
        action={
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={openNew}
          >
            <Plus size={14} /> Nuevo Tipo
          </button>
        }
      >
        <table className="w-full text-sm">
          <thead className="bg-surface-2 text-text-muted text-xs uppercase tracking-wide">
            <tr>
              <th className="px-4 py-2 text-left font-semibold">Tipo</th>
              <th className="px-4 py-2 text-left font-semibold">Categoría</th>
              <th className="px-4 py-2 text-left font-semibold">Precio / m³</th>
              <th className="px-4 py-2 text-left font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {woodTypes.map((wt) => (
              <tr key={wt.id} className="hover:bg-surface-2/50">
                <td className="px-4 py-2">
                  🪵 <strong>{wt.name}</strong>
                </td>
                <td className="px-4 py-2">
                  <span
                    className={
                      "badge " +
                      (wt.category === "larga"
                        ? "badge-info"
                        : wt.category === "corta"
                          ? "badge-success"
                          : "badge-warning")
                    }
                  >
                    {CAT[wt.category]}
                  </span>
                </td>
                <td className="px-4 py-2 font-semibold">
                  {fmt(wt.price_per_m3)}
                </td>
                <td className="px-4 py-2">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm btn-icon"
                      onClick={() => openEdit(wt)}
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm btn-icon"
                      onClick={() => del(wt.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTableShell>
    </>
  );
}

function QuotationsTab({ notify }) {
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    quotationsAPI
      .list({ limit: 100 })
      .then(setQuotations)
      .catch((err) => notify(err.message, "error"))
      .finally(() => setLoading(false));
  }, [notify]);

  return (
    <DataTableShell title="Cotizaciones" count={quotations.length}>
      {loading ? (
        <div className="p-8 text-text-subtle">Cargando…</div>
      ) : (
        <table className="w-full text-sm">
          <thead className="bg-surface-2 text-text-muted text-xs uppercase tracking-wide">
            <tr>
              <th className="px-4 py-2 text-left font-semibold">ID</th>
              <th className="px-4 py-2 text-left font-semibold">Cliente</th>
              <th className="px-4 py-2 text-left font-semibold">Fecha</th>
              <th className="px-4 py-2 text-left font-semibold">Items</th>
              <th className="px-4 py-2 text-left font-semibold">Total</th>
              <th className="px-4 py-2 text-left font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {quotations.map((q) => (
              <tr key={q.id} className="hover:bg-surface-2/50">
                <td className="px-4 py-2 font-display text-accent">
                  #{q.id}
                </td>
                <td className="px-4 py-2">{q.client_name}</td>
                <td className="px-4 py-2">
                  {new Date(q.created_at).toLocaleDateString("es-CO")}
                </td>
                <td className="px-4 py-2">{q.item_count}</td>
                <td className="px-4 py-2 font-bold">{fmt(q.grand_total)}</td>
                <td className="px-4 py-2">
                  <span
                    className={
                      "badge " +
                      (q.status === "vigente"
                        ? "badge-success"
                        : "badge-danger")
                    }
                  >
                    {q.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </DataTableShell>
  );
}

function UsersTab({ notify }) {
  const [users, setUsers] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    role: "client",
    password: "",
  });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await usersAPI.list());
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    try {
      await usersAPI.create(form);
      notify("Usuario registrado");
      setModal(false);
      load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <>
      {modal && (
        <Modal title="Nuevo Usuario" onClose={() => setModal(false)}>
          {[
            ["name", "Nombre completo", "text"],
            ["email", "Correo electrónico", "email"],
            ["password", "Contraseña", "password"],
          ].map(([f, label, t]) => (
            <div className="form-group" key={f}>
              <label className="form-label">{label}</label>
              <input
                type={t}
                className="form-input"
                value={form[f]}
                onChange={(e) =>
                  setForm((p) => ({ ...p, [f]: e.target.value }))
                }
              />
            </div>
          ))}
          <div className="form-group">
            <label className="form-label">Rol</label>
            <select
              className="form-input"
              value={form.role}
              onChange={(e) =>
                setForm((p) => ({ ...p, role: e.target.value }))
              }
            >
              <option value="client">Cliente</option>
              <option value="admin">Administrador</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setModal(false)}
            >
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" onClick={save}>
              Crear Usuario
            </button>
          </div>
        </Modal>
      )}
      <DataTableShell
        title="Usuarios"
        count={users.length}
        action={
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setModal(true)}
          >
            <Plus size={14} /> Nuevo Usuario
          </button>
        }
      >
        {loading ? (
          <div className="p-8 text-text-subtle">Cargando…</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-text-muted text-xs uppercase tracking-wide">
              <tr>
                <th className="px-4 py-2 text-left font-semibold">Nombre</th>
                <th className="px-4 py-2 text-left font-semibold">Email</th>
                <th className="px-4 py-2 text-left font-semibold">Rol</th>
                <th className="px-4 py-2 text-left font-semibold">
                  Registrado
                </th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-surface-2/50">
                  <td className="px-4 py-2">{u.name}</td>
                  <td className="px-4 py-2 text-text-subtle">{u.email}</td>
                  <td className="px-4 py-2">
                    <span
                      className={
                        "badge " +
                        (u.role === "admin" ? "badge-warning" : "badge-info")
                      }
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-text-subtle text-xs">
                    {new Date(u.created_at).toLocaleDateString("es-CO")}
                  </td>
                  <td className="px-4 py-2">
                    <Lock size={14} className="text-text-subtle" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </DataTableShell>
    </>
  );
}

export default function Admin() {
  const { user, notify, setPage } = useApp();
  const [tab, setTab] = useState("dashboard");
  const [woodTypes, setWoodTypes] = useState([]);

  const reloadWoodTypes = useCallback(() => {
    inventoryAPI
      .listWoodTypes({ active_only: false })
      .then(setWoodTypes)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.role === "admin") reloadWoodTypes();
  }, [user, reloadWoodTypes]);

  if (!user || user.role !== "admin") {
    return (
      <div className="text-center py-20 px-6">
        <div className="text-6xl mb-4">🔒</div>
        <h2 className="font-display font-bold text-3xl text-text mb-3">
          Acceso Restringido
        </h2>
        <p className="text-text-muted mb-6">
          Debes iniciar sesión como administrador.
        </p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setPage("login")}
        >
          Iniciar Sesión
        </button>
      </div>
    );
  }

  const TABS = [
    { id: "dashboard", label: "Dashboard" },
    { id: "inventory", label: "Inventario" },
    { id: "woodtypes", label: "Tipos de Madera" },
    { id: "quotations", label: "Cotizaciones" },
    { id: "users", label: "Usuarios" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8">
        <h1 className="font-display font-black text-3xl md:text-4xl text-primary">
          Panel <span className="text-accent">Administrativo</span>
        </h1>
        <div className="flex flex-wrap gap-1 bg-surface border border-border rounded-full p-1">
          {TABS.map((t) => (
            <button
              type="button"
              key={t.id}
              className={
                "px-4 py-1.5 rounded-full text-sm font-medium transition cursor-pointer " +
                (tab === t.id
                  ? "bg-primary text-white shadow-sm"
                  : "text-text-muted hover:text-primary")
              }
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {tab === "dashboard" && <Dashboard notify={notify} />}
      {tab === "inventory" && (
        <InventoryTab notify={notify} woodTypes={woodTypes} />
      )}
      {tab === "woodtypes" && (
        <WoodTypesTab
          notify={notify}
          woodTypes={woodTypes}
          reloadWoodTypes={reloadWoodTypes}
        />
      )}
      {tab === "quotations" && <QuotationsTab notify={notify} />}
      {tab === "users" && <UsersTab notify={notify} />}
    </div>
  );
}

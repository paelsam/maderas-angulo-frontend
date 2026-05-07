import { useEffect, useState } from "react";
import { Plus, Trash2, FileDown, Save } from "lucide-react";
import { useApp } from "@/contexts/AppContext";
import { inventoryAPI } from "@/services/inventory";
import { quotationsAPI } from "@/services/quotations";

const fmt = (n) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(n);

const calcM3 = (largo, ancho, alto) =>
  (parseFloat(largo) * parseFloat(ancho) * parseFloat(alto)) / 10;

const emptyItem = () => ({
  id: Date.now(),
  woodTypeId: "",
  largo: 4,
  ancho: 0.25,
  alto: 0.05,
  qty: 1,
  customPrice: "",
});

export default function Quotation() {
  const { user, notify } = useApp();

  const [woodTypes, setWoodTypes] = useState([]);
  const [client, setClient] = useState(user?.name || "");
  const [clientEmail, setEmail] = useState(user?.email || "");
  const [clientPhone, setPhone] = useState("");
  const [purchaseType, setPurchaseType] = useState("pulgadas");
  const [items, setItems] = useState([emptyItem()]);
  const [saving, setSaving] = useState(false);

  const [transport, setTransport] = useState(85000);
  const [loadingCost, setLoadingCost] = useState(50000);
  const [unloading, setUnloading] = useState(50000);
  const [salvoConducto, setSalvo] = useState(0);
  const [advancePct, setAdvancePct] = useState(20);
  const [autoSalvo, setAutoSalvo] = useState(true);

  useEffect(() => {
    inventoryAPI
      .listWoodTypes({ active_only: true })
      .then((wt) => {
        setWoodTypes(wt);
        if (wt.length > 0)
          setItems([{ ...emptyItem(), woodTypeId: wt[0].id }]);
      })
      .catch((err) =>
        notify("Error cargando tipos de madera: " + err.message, "error"),
      );
  }, [notify]);

  const updateItem = (id, field, val) =>
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, [field]: val } : i)),
    );

  const enrichedItems = items.map((item) => {
    const wood =
      woodTypes.find((w) => w.id === Number(item.woodTypeId)) ||
      woodTypes[0] ||
      {};
    const m3 = calcM3(item.largo, item.ancho, item.alto);
    const pricePerM3 = Number(wood.price_per_m3 || wood.pricePerM3 || 0);
    const unitPrice = item.customPrice
      ? parseFloat(item.customPrice)
      : m3 * pricePerM3;
    return {
      ...item,
      wood,
      m3,
      unitPrice,
      total: unitPrice * parseInt(item.qty || 1),
    };
  });

  const totalM3 = enrichedItems.reduce(
    (s, i) => s + i.m3 * (i.qty || 1),
    0,
  );
  const subtotal = enrichedItems.reduce((s, i) => s + i.total, 0);
  const salvoCalc = autoSalvo
    ? Math.round(totalM3 * 15000)
    : parseFloat(salvoConducto) || 0;
  const extraCosts =
    parseFloat(transport || 0) +
    parseFloat(loadingCost || 0) +
    parseFloat(unloading || 0) +
    salvoCalc;
  const grandTotal = subtotal + extraCosts;
  const advance = Math.round(grandTotal * (advancePct / 100));

  const saveQuotation = async () => {
    if (!client) {
      notify("Ingresa el nombre del cliente", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        client_name: client,
        client_email: clientEmail || undefined,
        client_phone: clientPhone || undefined,
        purchase_type: purchaseType,
        notes: `Dimensiones: ${enrichedItems
          .map(
            (i) =>
              `${i.wood?.name || i.woodTypeId}: ${i.largo}×${i.ancho}×${i.alto}m (${i.qty} und)`,
          )
          .join("; ")}`,
        items: enrichedItems.map((i) => ({
          wood_type_id: Number(i.woodTypeId),
          largo: parseFloat(i.largo),
          ancho: parseFloat(i.ancho),
          alto: parseFloat(i.alto),
          quantity: parseInt(i.qty || 1),
          custom_unit_price: i.customPrice ? parseFloat(i.customPrice) : null,
        })),
        transport_cost: parseFloat(transport) || 0,
        loading_cost: parseFloat(loadingCost) || 0,
        unloading_cost: parseFloat(unloading) || 0,
        salvoconducto_manual: !autoSalvo,
        salvoconducto_cost: autoSalvo ? null : parseFloat(salvoConducto) || 0,
        advance_percentage: advancePct,
      };

      const created = await quotationsAPI.create(payload);
      notify("Cotización #" + created.id + " guardada en el sistema");
    } catch (err) {
      notify("Error al guardar: " + err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 md:px-8 py-12">
      <div className="flex flex-wrap justify-between items-start gap-4 mb-8">
        <div>
          <div className="text-xs uppercase tracking-[4px] text-accent font-semibold">
            COTIZACIÓN — ANGWOOD
          </div>
          <h1 className="font-display font-black text-3xl md:text-4xl text-primary mt-1">
            Nueva <span className="text-accent">Cotización</span>
          </h1>
        </div>
        <select
          className="form-input w-auto"
          value={purchaseType}
          onChange={(e) => setPurchaseType(e.target.value)}
        >
          <option value="pulgadas">Por Pulgadas</option>
          <option value="pedido">Por Pedido</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-surface border border-border rounded-2xl p-6 mb-6">
        <div className="form-group mb-0">
          <label className="form-label">Nombre del cliente</label>
          <input
            className="form-input"
            value={client}
            onChange={(e) => setClient(e.target.value)}
            placeholder="Nombre completo"
          />
        </div>
        <div className="form-group mb-0">
          <label className="form-label">Teléfono</label>
          <input
            className="form-input"
            value={clientPhone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="3xx xxx xxxx"
          />
        </div>
        <div className="form-group mb-0 md:col-span-2">
          <label className="form-label">Correo electrónico</label>
          <input
            className="form-input"
            value={clientEmail}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="correo@ejemplo.com"
          />
        </div>
      </div>

      <div className="flex justify-between items-center mb-3">
        <h3 className="font-semibold text-base text-text">Piezas de madera</h3>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() =>
            setItems((p) => [
              ...p,
              { ...emptyItem(), woodTypeId: woodTypes[0]?.id || "" },
            ])
          }
        >
          <Plus size={14} /> Agregar pieza
        </button>
      </div>

      <div className="overflow-x-auto bg-white border border-border rounded-xl mb-6">
        <table className="w-full text-sm">
          <thead className="bg-surface-2 text-text-muted text-xs uppercase tracking-wide">
            <tr>
              <th className="text-left px-3 py-2 font-semibold">
                Tipo de Madera
              </th>
              <th className="text-left px-3 py-2 font-semibold">Largo (m)</th>
              <th className="text-left px-3 py-2 font-semibold">Ancho (m)</th>
              <th className="text-left px-3 py-2 font-semibold">Alto (m)</th>
              <th className="text-left px-3 py-2 font-semibold">Cant.</th>
              <th className="text-left px-3 py-2 font-semibold">
                Precio Unit.
              </th>
              <th className="text-left px-3 py-2 font-semibold">Vol. (m³)</th>
              <th className="text-left px-3 py-2 font-semibold">Total</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {enrichedItems.map((item) => (
              <tr key={item.id} className="hover:bg-surface-2/50">
                <td className="px-3 py-2">
                  <select
                    className="form-input py-1 px-2 text-xs"
                    value={item.woodTypeId}
                    onChange={(e) =>
                      updateItem(item.id, "woodTypeId", e.target.value)
                    }
                  >
                    {woodTypes.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </td>
                {["largo", "ancho", "alto"].map((f) => (
                  <td key={f} className="px-3 py-2">
                    <input
                      type="number"
                      step="0.01"
                      className="form-input py-1 px-2 text-xs w-20"
                      value={item[f]}
                      onChange={(e) => updateItem(item.id, f, e.target.value)}
                    />
                  </td>
                ))}
                <td className="px-3 py-2">
                  <input
                    type="number"
                    min="1"
                    className="form-input py-1 px-2 text-xs w-16"
                    value={item.qty}
                    onChange={(e) =>
                      updateItem(item.id, "qty", e.target.value)
                    }
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    className="form-input py-1 px-2 text-xs w-28"
                    placeholder="Auto"
                    value={item.customPrice}
                    onChange={(e) =>
                      updateItem(item.id, "customPrice", e.target.value)
                    }
                  />
                </td>
                <td className="px-3 py-2 text-accent font-semibold">
                  {(item.m3 * item.qty).toFixed(4)}
                </td>
                <td className="px-3 py-2 font-bold">{fmt(item.total)}</td>
                <td className="px-3 py-2">
                  <button
                    type="button"
                    className="btn btn-danger btn-sm btn-icon"
                    onClick={() =>
                      setItems((p) => p.filter((i) => i.id !== item.id))
                    }
                    disabled={items.length === 1}
                  >
                    <Trash2 size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-right text-sm text-text-muted mb-6">
        Volumen total:{" "}
        <strong className="text-accent">{totalM3.toFixed(4)} m³</strong> ·
        Fórmula: m³ = L × A × Al / 10
      </div>

      <div className="bg-surface border border-border rounded-2xl p-6 mb-6">
        <div className="font-display font-bold text-text mb-4">
          Costos adicionales y logística
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            ["Transporte (COP)", transport, setTransport],
            ["Cargue (COP)", loadingCost, setLoadingCost],
            ["Descargue (COP)", unloading, setUnloading],
          ].map(([label, val, set]) => (
            <div key={label}>
              <label className="form-label">{label}</label>
              <input
                type="number"
                className="form-input"
                value={val}
                onChange={(e) => set(e.target.value)}
              />
            </div>
          ))}
          <div>
            <label className="form-label">
              Salvoconducto{" "}
              {autoSalvo
                ? "(auto: " + totalM3.toFixed(2) + "m³ × $15.000)"
                : "(manual)"}
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                className="form-input flex-1"
                value={autoSalvo ? salvoCalc : salvoConducto}
                disabled={autoSalvo}
                onChange={(e) => setSalvo(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-ghost btn-sm whitespace-nowrap"
                onClick={() => setAutoSalvo((v) => !v)}
              >
                {autoSalvo ? "Manual" : "Auto"}
              </button>
            </div>
          </div>
          <div>
            <label className="form-label">Anticipo operativo (%)</label>
            <input
              type="number"
              min="0"
              max="100"
              className="form-input"
              value={advancePct}
              onChange={(e) => setAdvancePct(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      <div className="bg-white border border-border-strong rounded-2xl p-6 shadow-sm">
        {[
          ["Subtotal madera", fmt(subtotal)],
          ["Transporte", fmt(parseFloat(transport || 0))],
          [
            "Cargue / Descargue",
            fmt(
              parseFloat(loadingCost || 0) + parseFloat(unloading || 0),
            ),
          ],
          [`Salvoconducto (${totalM3.toFixed(2)} m³)`, fmt(salvoCalc)],
        ].map(([label, value]) => (
          <div
            key={label}
            className="flex justify-between py-2 text-sm border-b border-border last:border-0"
          >
            <span className="text-text-muted">{label}</span>
            <span>{value}</span>
          </div>
        ))}
        <div className="flex justify-between items-baseline pt-4 mt-2 border-t-2 border-primary">
          <span className="font-display font-bold text-lg uppercase tracking-wide">
            TOTAL
          </span>
          <span className="font-display font-black text-3xl text-primary">
            {fmt(grandTotal)}
          </span>
        </div>
        <div className="flex justify-between mt-3 text-sm text-text-muted">
          <span>Anticipo operativo ({advancePct}%)</span>
          <span className="text-accent font-bold">{fmt(advance)}</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mt-6">
        <button
          type="button"
          className="btn btn-ghost flex-1"
          onClick={() =>
            notify("Función de impresión disponible en producción", "info")
          }
        >
          <FileDown size={16} /> Descargar PDF
        </button>
        <button
          type="button"
          className="btn btn-primary flex-1"
          onClick={saveQuotation}
          disabled={saving}
        >
          <Save size={16} /> {saving ? "Guardando…" : "Guardar Cotización"}
        </button>
      </div>

      {!user && (
        <p className="text-center mt-4 text-sm text-text-subtle">
          La cotización se guardará como anónima.
        </p>
      )}
    </div>
  );
}

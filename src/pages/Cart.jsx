import { Trash2, ShoppingCart, ArrowRight } from "lucide-react";
import { useApp } from "@/contexts/AppContext";

const fmt = (n) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(n);

export default function Cart() {
  const { cart, removeFromCart, updateCartQty, setPage, user, notify } =
    useApp();

  const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const transport = subtotal > 0 ? 85000 : 0;
  const total = subtotal + transport;

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-6 md:px-8 py-16">
        <div className="text-center py-16 bg-surface border border-border rounded-2xl">
          <div className="text-6xl mb-4">🛒</div>
          <h3 className="font-display font-bold text-2xl text-text mb-2">
            Carrito vacío
          </h3>
          <p className="text-text-muted mb-6">
            Aún no has agregado productos a tu carrito.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setPage("catalog")}
          >
            <ShoppingCart size={16} /> Explorar Catálogo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 md:px-8 py-12">
      <h1 className="font-display font-black text-3xl md:text-4xl text-primary mb-8">
        Tu <span className="text-accent">Carrito</span>
      </h1>

      {!user && (
        <div className="bg-surface border border-border rounded-md px-4 py-3 mb-5 text-sm text-text-muted">
          ℹ️{" "}
          <button
            type="button"
            className="text-primary font-semibold hover:underline cursor-pointer"
            onClick={() => setPage("login")}
          >
            Inicia sesión
          </button>{" "}
          para guardar tu carrito y acceder a pagos en línea.
        </div>
      )}

      <div className="space-y-3">
        {cart.map((item) => (
          <div
            key={item.id}
            className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-4 bg-white border border-border rounded-xl p-4"
          >
            <span className="text-3xl">{item.emoji}</span>
            <div>
              <div className="font-display font-bold text-text">
                {item.woodName}
              </div>
              <div className="text-xs text-text-muted">
                {item.largo}m × {item.ancho}m × {item.alto}m · {fmt(item.price)}{" "}
                c/u
              </div>
            </div>
            <div className="flex items-center gap-2 bg-surface-2 rounded-md p-1">
              <button
                type="button"
                className="w-7 h-7 rounded bg-white border border-border text-text font-bold cursor-pointer hover:border-primary"
                onClick={() => updateCartQty(item.id, item.qty - 1)}
              >
                −
              </button>
              <span className="min-w-[24px] text-center text-sm font-semibold">
                {item.qty}
              </span>
              <button
                type="button"
                className="w-7 h-7 rounded bg-white border border-border text-text font-bold cursor-pointer hover:border-primary"
                onClick={() => updateCartQty(item.id, item.qty + 1)}
              >
                +
              </button>
            </div>
            <div className="flex flex-col items-end gap-2">
              <div className="font-bold text-primary text-base">
                {fmt(item.price * item.qty)}
              </div>
              <button
                type="button"
                className="btn btn-danger btn-sm btn-icon"
                onClick={() => removeFromCart(item.id)}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 bg-surface border border-border rounded-2xl p-6">
        <div className="flex justify-between py-2 border-b border-border">
          <span className="text-text-muted">
            Subtotal ({cart.reduce((s, i) => s + i.qty, 0)} piezas)
          </span>
          <span className="font-semibold">{fmt(subtotal)}</span>
        </div>
        <div className="flex justify-between py-2 border-b border-border">
          <span className="text-text-muted">Transporte estimado</span>
          <span>{fmt(transport)}</span>
        </div>
        <div className="flex justify-between py-2 text-xs text-text-subtle">
          <span>Salvoconducto (según m³)</span>
          <span>Se calculará en cotización</span>
        </div>
        <div className="flex justify-between items-baseline pt-4 mt-2 border-t border-border-strong">
          <span className="font-display font-bold text-lg text-text">
            Total estimado
          </span>
          <span className="font-display font-black text-2xl text-primary">
            {fmt(total)}
          </span>
        </div>

        <div className="flex flex-wrap gap-3 mt-6">
          <button
            type="button"
            className="btn btn-ghost flex-1"
            onClick={() => setPage("catalog")}
          >
            Seguir comprando
          </button>
          <button
            type="button"
            className="btn btn-secondary flex-1"
            onClick={() => {
              setPage("quotation");
              notify("Productos enviados a cotización");
            }}
          >
            <ArrowRight size={16} /> Generar Cotización
          </button>
          <button
            type="button"
            className="btn btn-primary flex-1"
            onClick={() =>
              notify(
                user ? "Procesando pago…" : "Inicia sesión para pagar",
                user ? "success" : "error",
              )
            }
          >
            Proceder al Pago
          </button>
        </div>
      </div>
    </div>
  );
}

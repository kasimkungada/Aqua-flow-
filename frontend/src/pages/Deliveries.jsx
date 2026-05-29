import { useEffect, useState } from "react";
import { CheckCircle2, Truck, MapPin, Phone, Share2 } from "lucide-react";
import { api, inr, formatApiError } from "../lib/api";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../components/ui/select";
import StatusBadge from "../components/StatusBadge";
import RoutePreview from "../components/RoutePreview";
import { useBusiness } from "../context/BusinessContext";
import { deliveryConfirmMessage, openWhatsApp } from "../lib/whatsapp";
import { toast } from "sonner";

export default function Deliveries() {
  const { business } = useBusiness();
  const businessName = business?.business_name || "AquaFlow";
  const [orders, setOrders] = useState([]);
  const [boys, setBoys] = useState([]);
  const [areaStaff, setAreaStaff] = useState({});
  const [boyFilter, setBoyFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = boyFilter !== "all" ? { delivery_boy_id: boyFilter } : {};
      const [o, b, as] = await Promise.all([
        api.get("/orders", { params }),
        api.get("/delivery-boys"),
        api.get("/area-staff"),
      ]);
      const active = o.data.filter((x) => x.status === "pending" || x.status === "dispatched");
      setOrders(active);
      setBoys(b.data);
      setAreaStaff(as.data || {});
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [boyFilter]);

  const markDelivered = async (o) => {
    try {
      await api.patch(`/orders/${o.id}`, { status: "delivered" });
      toast.success("Marked as delivered");
      load();
    } catch (e) { toast.error(formatApiError(e)); }
  };

  const dispatch = async (o) => {
    try {
      await api.patch(`/orders/${o.id}`, { status: "dispatched" });
      toast.success("Order dispatched");
      load();
    } catch (e) { toast.error(formatApiError(e)); }
  };

  const sendWaConfirm = (o) => {
    const text = deliveryConfirmMessage({
      businessName,
      customerName: o.customer_name,
      jars: o.jar_quantity,
      amount: o.total_amount,
    });
    if (!openWhatsApp(o.customer_phone, text)) toast.error("Phone number missing");
  };

  return (
    <div className="space-y-6" data-testid="deliveries-page">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight">
            Deliveries <span className="text-slate-400 font-normal">(वितरण)</span>
          </h1>
          <p className="text-slate-600 mt-1">Live pipeline — aaj kya bhejna hai, kaun le jayega.</p>
        </div>
        <div className="flex items-center gap-2">
          <RoutePreview
            orders={orderedRoute(orders, areaStaff)}
            triggerLabel="View Route"
            triggerTestId="view-route-button"
          />
          <div className="min-w-[220px]">
            <Select value={boyFilter} onValueChange={setBoyFilter}>
              <SelectTrigger data-testid="delivery-boy-filter"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Delivery Staff</SelectItem>
                {boys.map((b) => (
                  <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-slate-500">Loading…</div>
      ) : orders.length === 0 ? (
        <Card className="p-10 text-center bg-white border-slate-200 rounded-xl">
          <div className="text-slate-900 font-semibold">All caught up 🙌</div>
          <div className="text-slate-500 text-sm mt-1">No pending or dispatched deliveries right now.</div>
        </Card>
      ) : (
        <GroupedDeliveries
          orders={orders}
          areaStaff={areaStaff}
          onDispatch={dispatch}
          onMarkDelivered={markDelivered}
          onWaConfirm={sendWaConfirm}
        />
      )}
    </div>
  );
}

function orderedRoute(orders, areaStaff) {
  const groups = new Map();
  orders.forEach((o) => {
    const a = (o.customer_area || "").trim() || "Unassigned";
    if (!groups.has(a)) groups.set(a, []);
    groups.get(a).push(o);
  });
  const sortedAreas = Array.from(groups.entries()).sort(([aName, aItems], [bName, bItems]) => {
    if (aName === "Unassigned") return 1;
    if (bName === "Unassigned") return -1;
    const aStaff = areaStaff?.[aName]?.boy_name ? 0 : 1;
    const bStaff = areaStaff?.[bName]?.boy_name ? 0 : 1;
    if (aStaff !== bStaff) return aStaff - bStaff;
    if (aItems.length !== bItems.length) return bItems.length - aItems.length;
    return aName.localeCompare(bName);
  });
  const flat = [];
  sortedAreas.forEach(([, items]) => items.forEach((o) => flat.push(o)));
  return flat;
}

function GroupedDeliveries({ orders, areaStaff, onDispatch, onMarkDelivered, onWaConfirm }) {
  const groups = new Map();
  orders.forEach((o) => {
    const a = (o.customer_area || "").trim() || "Unassigned";
    if (!groups.has(a)) groups.set(a, []);
    groups.get(a).push(o);
  });
  // Route ordering: areas with assigned active staff first, then by descending pending count, then alpha.
  const ordered = Array.from(groups.entries()).sort(([aName, aItems], [bName, bItems]) => {
    if (aName === "Unassigned") return 1;
    if (bName === "Unassigned") return -1;
    const aStaff = areaStaff?.[aName]?.boy_name ? 0 : 1;
    const bStaff = areaStaff?.[bName]?.boy_name ? 0 : 1;
    if (aStaff !== bStaff) return aStaff - bStaff;
    if (aItems.length !== bItems.length) return bItems.length - aItems.length;
    return aName.localeCompare(bName);
  });

  return (
    <div className="space-y-6" data-testid="deliveries-grouped">
      {ordered.map(([area, items], idx) => {
        const staff = areaStaff?.[area]?.boy_name;
        return (
          <div key={area} data-testid={`delivery-area-${area}`}>
            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-sky-600 text-white text-xs font-bold">
                  {idx + 1}
                </span>
                <div>
                  <div className="font-heading font-semibold text-slate-900 flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-sky-600" /> {area}
                  </div>
                  <div className="text-xs text-slate-500">
                    {items.length} {items.length === 1 ? "delivery" : "deliveries"} pending
                  </div>
                </div>
              </div>
              {staff ? (
                <span className="text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-full px-2.5 py-1"
                  data-testid={`area-staff-${area}`}>
                  Staff: {staff}
                </span>
              ) : area !== "Unassigned" ? (
                <span className="text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200 rounded-full px-2.5 py-1"
                  data-testid={`area-no-staff-${area}`}>
                  No assigned staff
                </span>
              ) : null}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((o) => (
                <Card key={o.id} className="p-5 bg-white border-slate-200 rounded-xl hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-heading font-semibold text-slate-900">{o.customer_name}</div>
                      <div className="flex items-center gap-1 text-sm text-slate-500 mt-1">
                        <Phone className="h-3.5 w-3.5" /> {o.customer_phone}
                      </div>
                    </div>
                    <StatusBadge status={o.status} />
                  </div>
                  <div className="mt-3 flex items-start gap-1 text-sm text-slate-600">
                    <MapPin className="h-3.5 w-3.5 mt-0.5 text-slate-400" />
                    <span>{o.customer_address}</span>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-sm bg-sky-50/60 border border-sky-100 rounded-lg px-3 py-2">
                    <div>
                      <div className="text-slate-500 text-xs">Jars × price</div>
                      <div className="font-semibold">{o.jar_quantity} × {inr(o.price_per_jar)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-slate-500 text-xs">Total</div>
                      <div className="font-heading font-bold text-sky-700">{inr(o.total_amount)}</div>
                    </div>
                  </div>
                  <div className="mt-3 text-sm text-slate-600">
                    <span className="text-slate-500">Assigned: </span>
                    {o.delivery_boy_name || <span className="text-slate-400">Unassigned</span>}
                  </div>
                  <div className="mt-4 flex gap-2 flex-wrap">
                    {o.status === "pending" && (
                      <Button variant="outline" size="sm" onClick={() => onDispatch(o)}
                        data-testid={`dispatch-delivery-${o.id}`}>
                        <Truck className="h-4 w-4 mr-1" /> Dispatch
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={() => onWaConfirm(o)}
                      className="text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                      data-testid={`wa-confirm-${o.id}`}>
                      <Share2 className="h-4 w-4 mr-1" /> WhatsApp
                    </Button>
                    <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 ml-auto"
                      onClick={() => onMarkDelivered(o)}
                      data-testid={`mark-delivered-${o.id}`}>
                      <CheckCircle2 className="h-4 w-4 mr-1" /> Mark Delivered
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

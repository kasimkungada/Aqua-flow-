import { useState } from "react";
import { MapPin, ExternalLink, Navigation } from "lucide-react";
import { Button } from "./ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "./ui/dialog";
import { Card } from "./ui/card";
import { buildRouteUrl, openRoute } from "../lib/maps";

// `orders` should already be sorted in delivery order (e.g. by area route ordering).
export default function RoutePreview({ orders, triggerLabel = "View Route", triggerTestId = "view-route-button" }) {
  const [open, setOpen] = useState(false);
  const stops = orders
    .map((o) => o.customer_address)
    .filter((a) => a && a.trim());
  const url = buildRouteUrl(stops);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" data-testid={triggerTestId} className="text-sky-700 border-sky-200 hover:bg-sky-50">
          <Navigation className="h-4 w-4 mr-1" /> {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            Delivery Route — {orders.length} stop{orders.length === 1 ? "" : "s"}
          </DialogTitle>
        </DialogHeader>
        {orders.length === 0 ? (
          <div className="py-10 text-center text-slate-500" data-testid="route-empty">
            No pending deliveries to route.
          </div>
        ) : (
          <Card className="border-slate-200 max-h-[55vh] overflow-y-auto">
            <ol className="divide-y divide-slate-100" data-testid="route-stops">
              {orders.map((o, idx) => (
                <li key={o.id} className="flex items-start gap-3 px-4 py-3">
                  <div className="h-7 w-7 rounded-full bg-sky-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                    {idx + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-slate-900 truncate">{o.customer_name}</div>
                    <div className="text-xs text-slate-500 truncate flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {o.customer_address}
                    </div>
                    {o.customer_area && (
                      <div className="text-[11px] text-sky-700 mt-0.5">Area: {o.customer_area}</div>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-slate-700 bg-sky-50 border border-sky-100 rounded-md px-2 py-1 shrink-0">
                    {o.jar_quantity} jar{o.jar_quantity === 1 ? "" : "s"}
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        )}
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>Close</Button>
          <Button
            disabled={!url}
            onClick={() => { openRoute(stops); }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
            data-testid="open-google-maps-button"
          >
            <ExternalLink className="h-4 w-4 mr-1" /> Open in Google Maps
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

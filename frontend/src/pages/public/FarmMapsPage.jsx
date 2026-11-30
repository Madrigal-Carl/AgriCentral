import { useMemo, useState } from "react";
import { Wheat, Search, X } from "lucide-react";
import { PageHeader } from "@/components/public";
import { Select, MapboxMap } from "@/components/ui";
import { useFarmMap } from "@/hooks/useFarms";
import { useLookups, lookupOptions } from "@/hooks/useLookups";

const MAX_POPUP_CROPS = 3;

// "13.44560, 121.84030" (latitude, longitude, 5 decimals).
const formatCoordinates = (location) =>
  `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`;

// Stage of the latest approved report, plus its area when reported.
const cropStageText = (c) =>
  c.latestAreaHa > 0 ? `${c.stageLabel} · ${c.latestAreaHa.toLocaleString()} ha` : c.stageLabel;

const PopupLabel = ({ children }) => (
  <div className="mb-0.5 text-[10px] uppercase tracking-wider text-secondary">{children}</div>
);

// Crops arrive sorted by yield kg (sum of approved harvested production),
// then planted quantity (both descending).
function FarmPopup({ farm, onClose }) {
  const shown = farm.crops.slice(0, MAX_POPUP_CROPS);
  const hidden = farm.crops.length - shown.length;
  return (
    <div className="relative w-64 rounded-md border border-border bg-surface p-3 text-left shadow-lg">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-1.5 top-1.5 p-1 text-secondary hover:text-foreground"
      >
        <X className="h-3.5 w-3.5" />
      </button>
      <div className="pr-5 text-[13px] font-bold text-foreground">{farm.tag}</div>
      <div className="text-xs text-foreground">{farm.address}</div>
      <div className="mb-1.5 text-[11px] text-secondary">{formatCoordinates(farm.location)}</div>
      <div className="mb-1 border-t border-border pt-1">
        <PopupLabel>{farm.farmers.length > 1 ? "Farmers" : "Farmer"}</PopupLabel>
        <div className="text-xs font-semibold text-foreground">
          {farm.farmers.length ? farm.farmers.join(", ") : <span className="font-normal text-secondary">Unassigned</span>}
        </div>
      </div>
      <div className="mb-1 border-t border-border pt-1">
        <PopupLabel>Yielded kg · approved reports</PopupLabel>
        <div className="text-sm font-bold text-foreground">{farm.yieldKg.toLocaleString()} kg</div>
      </div>
      <div className="border-t border-border pt-1">
        <PopupLabel>Crops</PopupLabel>
        {shown.length ? (
          shown.map((c, i) => (
            <div key={i} className="flex items-center justify-between gap-2.5 py-0.5">
              <span className="text-xs font-medium text-foreground">
                {c.name}
                {c.ownership === "farmer" && (
                  <span className="ml-1 text-[10px] font-semibold text-[#b45309] dark:text-[#f59e0b]">Farmer-owned</span>
                )}
              </span>
              <span className="whitespace-nowrap text-[11px] font-semibold text-secondary">{cropStageText(c)}</span>
            </div>
          ))
        ) : (
          <div className="text-xs text-secondary">No crops</div>
        )}
        {hidden > 0 && <div className="pt-0.5 text-[11px] text-secondary">+{hidden} more</div>}
      </div>
    </div>
  );
}

export function FarmMapsPage() {
  const [search, setSearch] = useState("");
  const [cropFilter, setCropFilter] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  // Map-specific data is derived from fully approved reports on the backend.
  const { data, isError, error } = useFarmMap({
    ...(search ? { search } : {}),
    ...(cropFilter ? { crop: cropFilter } : {}),
  });

  const { data: lookups } = useLookups();
  const cropOptions = lookupOptions(lookups?.crops);

  const farms = useMemo(() => {
    return (data?.farms ?? []).map((f) => ({
      id: f._id,
      tag: f.tag,
      address: f.address,
      location:
        f.latitude != null && f.longitude != null
          ? { lat: Number(f.latitude), lng: Number(f.longitude) }
          : null,
      farmers: (f.assignedFarmers || []).map((a) =>
        typeof a.farmer === "string" ? a.farmer : a.farmer?.fullName,
      ),
      crops: f.crops ?? [],
      yieldKg: f.yieldKg ?? 0,
    }));
  }, [data]);

  const filtered = useMemo(() => {
    return farms.filter((f) => !!f.location);
  }, [farms]);
  const selected = filtered.find((f) => f.id === selectedId);

  return (
    <div>
      <PageHeader
        title="Farm Maps"
        subtitle="Farm crops and yielded kg from reports approved by both AEW and Coordinator."
      />

      {isError && (
        <div className="mb-4 rounded-md bg-red-50 dark:bg-danger-10 px-3 py-2 text-sm text-red-600 dark:text-danger">
          {error?.response?.data?.message ||
            error?.message ||
            "Failed to load farms"}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3 border border-border bg-surface p-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by tag or address…"
            className="w-full border border-border bg-surface py-2.5 pl-9 pr-3 text-sm text-foreground outline-none placeholder:text-secondary focus:border-foreground"
          />
        </div>
        <Select
          value={cropFilter}
          onChange={setCropFilter}
          placeholder="All crops"
          options={[{ value: "", label: "All crops" }, ...cropOptions]}
        />
      </div>

      <MapboxMap
        pins={filtered.map((f) => ({ id: f.id, lat: f.location.lat, lng: f.location.lng, label: f.tag }))}
        selectedId={selectedId}
        onPin={(id) => setSelectedId((cur) => (cur === id ? null : id))}
        popup={selected && <FarmPopup farm={selected} onClose={() => setSelectedId(null)} />}
        height="h-[calc(100vh-260px)] min-h-[480px]"
        className="rounded-lg"
      />

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-secondary">
        <Wheat className="h-3.5 w-3.5 text-accent" />
        <span>Click a pin to see the farm's crops with their current stage, and cumulative yielded kg from fully approved reports only.</span>
      </div>
    </div>
  );
}

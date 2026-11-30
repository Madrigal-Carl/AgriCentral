import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import MapGL, { Layer, Marker, NavigationControl, Source } from "react-map-gl/mapbox";
import { MapPin } from "lucide-react";
import "mapbox-gl/dist/mapbox-gl.css";
import { useThemeStore } from "@/theme";

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;
// The whole island of Marinduque.
const ISLAND = [[121.8, 13.15], [122.2, 13.62]];
// PSGC boundaries (faeldon/philippines-json-maps), CC BY-IGO — same files KapeKonek uses, served from /public.
const ATTRIBUTION = { customAttribution: "Boundaries: NAMRIA, PSA via OCHA COD-AB (CC BY-IGO)" };
const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
// Mapbox paint can't read CSS variables, so read the accent token once.
const cssColor = (name, fallback) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
const byName = (key, name) => ["==", ["get", key], name ?? ""];

const useBoundaries = (level) =>
  useQuery({
    queryKey: ["boundaries", level],
    queryFn: () => fetch(`/boundaries/marinduque-${level}.geojson`).then((r) => (r.ok ? r.json() : Promise.reject(r))),
    staleTime: Infinity,
  });

/**
 * Mapbox map (from KapeKonek's MapPicker).
 * - `location` + `onPick`: one draggable pin; clicking the map moves it. Without `onPick` it only shows the pin.
 * - `center`: a new {lat,lng,zoom?} object flies there without moving the pin.
 * - `highlight`: { municipality, barangay } names to shade (barangay inside its municipality's outline). A new
 *   highlight object fits the map to that area.
 * - `pins` [{ id, lat, lng, label }], `selectedId`, `onPin(id)`, `popup` (shown above the selected pin): the farm map.
 */
export function MapboxMap({
  location,
  onPick,
  interactive = true,
  center,
  highlight,
  pins,
  selectedId,
  onPin,
  popup,
  height = "h-56",
  className = "",
}) {
  const map = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const theme = useThemeStore((s) => s.theme);
  const towns = useBoundaries("municipalities");
  const barangays = useBoundaries("barangays");
  const accent = useMemo(() => cssColor("--accent", "#00a86b"), []);

  const move = (point, zoom) => {
    const camera = { center: [point.lng, point.lat], zoom };
    if (reducedMotion()) map.current?.jumpTo(camera);
    else map.current?.flyTo({ ...camera, duration: 1200 });
  };

  useEffect(() => {
    if (center && loaded) move(center, center.zoom ?? 15);
  }, [center, loaded]);

  // Fit once per highlight object, as soon as the map and the area's polygon are both ready.
  const area = highlight?.barangay
    ? barangays.data?.features.find(
        (f) => f.properties.municipality === highlight.municipality && f.properties.barangay === highlight.barangay,
      )
    : towns.data?.features.find((f) => f.properties.municipality === highlight?.municipality);
  const fitted = useRef(null);
  useEffect(() => {
    if (!highlight?.fit || !loaded || !area || fitted.current === highlight) return;
    fitted.current = highlight;
    const [w, s, e, n] = area.properties.bbox;
    map.current?.fitBounds([[w, s], [e, n]], { padding: 40, duration: reducedMotion() ? 0 : 900 });
  }, [highlight, loaded, area]);

  // Farm map: fit to the pins whenever the set changes (and no area is being highlighted).
  const pinKey = pins?.map((p) => p.id).join(",");
  useEffect(() => {
    if (!loaded || !pins?.length || highlight?.fit) return;
    if (pins.length === 1) return move(pins[0], 15);
    const lngs = pins.map((p) => p.lng);
    const lats = pins.map((p) => p.lat);
    map.current?.fitBounds(
      [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
      { padding: 50, maxZoom: 15, duration: reducedMotion() ? 0 : 900 },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinKey, loaded]);

  const pick = (e) => onPick?.({ lat: Number(e.lngLat.lat.toFixed(6)), lng: Number(e.lngLat.lng.toFixed(6)) });
  const selectedPin = pins?.find((p) => p.id === selectedId);
  const municipality = highlight?.municipality ?? null;
  const barangay = highlight?.barangay ?? null;

  if (!TOKEN) {
    return (
      <div className={`grid w-full ${height} place-items-center border border-border bg-muted p-6 text-center text-sm text-secondary ${className}`}>
        The map isn’t available: set VITE_MAPBOX_TOKEN in the frontend .env.
      </div>
    );
  }

  return (
    <div className={`relative w-full ${height} overflow-hidden border border-border bg-muted ${className}`}>
      <MapGL
        ref={map}
        mapboxAccessToken={TOKEN}
        initialViewState={location ? { latitude: location.lat, longitude: location.lng, zoom: 15 } : { bounds: ISLAND, fitBoundsOptions: { padding: 16 } }}
        mapStyle={theme === "dark" ? "mapbox://styles/mapbox/dark-v11" : "mapbox://styles/mapbox/streets-v12"}
        cursor={onPick && interactive ? "crosshair" : "grab"}
        interactive={interactive}
        onClick={onPick && interactive ? pick : undefined}
        onLoad={() => setLoaded(true)}
        attributionControl={ATTRIBUTION}
        style={{ width: "100%", height: "100%" }}
      >
        {interactive && <NavigationControl position="top-right" showCompass={false} />}
        {towns.data && (
          <Source id="ac-municipalities" type="geojson" data={towns.data}>
            <Layer id="ac-municipality-fill" type="fill" filter={byName("municipality", municipality)} paint={{ "fill-color": accent, "fill-opacity": 0.12 }} />
            <Layer id="ac-municipality-line" type="line" filter={byName("municipality", municipality)} paint={{ "line-color": accent, "line-width": 2 }} />
          </Source>
        )}
        {barangays.data && (
          <Source id="ac-barangays" type="geojson" data={barangays.data}>
            <Layer
              id="ac-barangay-fill"
              type="fill"
              filter={["all", byName("municipality", municipality), byName("barangay", barangay)]}
              paint={{ "fill-color": "#E0A526", "fill-opacity": 0.28 }}
            />
            <Layer
              id="ac-barangay-line"
              type="line"
              filter={["all", byName("municipality", municipality), byName("barangay", barangay)]}
              paint={{ "line-color": "#E0A526", "line-width": 2 }}
            />
          </Source>
        )}
        {pins?.map((p) => {
          const on = p.id === selectedId;
          return (
            <Marker key={p.id} latitude={p.lat} longitude={p.lng} anchor="bottom" style={{ zIndex: on ? 3 : 1 }}>
              <button
                type="button"
                aria-label={p.label}
                aria-pressed={on}
                onClick={(e) => {
                  e.stopPropagation();
                  onPin?.(p.id);
                }}
                className={`block cursor-pointer border-0 bg-transparent p-0 transition-transform ${on ? "scale-125" : ""}`}
              >
                <MapPin className={`h-8 w-8 drop-shadow ${on ? "fill-[#E0A526]" : "fill-accent"} text-white`} strokeWidth={1.5} />
              </button>
            </Marker>
          );
        })}
        {selectedPin && popup && (
          <Marker latitude={selectedPin.lat} longitude={selectedPin.lng} anchor="bottom" offset={[0, -40]} style={{ zIndex: 5 }}>
            {popup}
          </Marker>
        )}
        {location && (
          <Marker
            latitude={location.lat}
            longitude={location.lng}
            anchor="bottom"
            draggable={Boolean(onPick) && interactive}
            onDragEnd={pick}
          >
            <MapPin className="h-9 w-9 fill-accent text-white drop-shadow" strokeWidth={1.5} />
          </Marker>
        )}
      </MapGL>
      {(municipality || barangay) && (
        <span className="pointer-events-none absolute bottom-3 left-3 rounded bg-surface/90 px-2 py-0.5 text-[11px] text-secondary">
          {barangay ? `${barangay}, ${municipality}` : municipality}
        </span>
      )}
    </div>
  );
}

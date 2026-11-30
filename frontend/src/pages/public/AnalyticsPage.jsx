import { useMemo, useEffect, useRef, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts";
import {
  Tractor,
  Beef,
  Wheat,
  Leaf,
  Download,
  Search,
  ChevronDown,
  Check,
  Loader2,
  LayoutGrid,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import { PageHeader, StatCard, ExportDropdown } from "@/components/public";
import { Button, Select } from "@/components/ui";
import {
  useAnalytics,
  useAnalyticsFarmers,
  downloadAnalyticsPdf,
  downloadAnalyticsExcel,
} from "@/hooks/useAnalytics";
import { useAssociations } from "@/hooks/useAssociations";
import { ModalShell } from "@/components/modal/ModalShell";
import {
  ANALYTICS_CHART_COLORS,
  CROP_STAGE_HEX,
  CROP_STAGE_LABEL,
  ANALYTICS_PERIOD_OPTIONS,
  ANALYTICS_MONTH_LABELS,
  ALL_ASSOCIATIONS_OPTION,
  ALL_FARMERS_OPTION,
  analyticsYearOptions,
} from "@/constants/data";

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_OPTIONS = analyticsYearOptions(CURRENT_YEAR);

const EXPORT_SECTIONS = [
  { value: "all", label: "All", icon: LayoutGrid },
  { value: "equipment", label: "Equipment", icon: Tractor },
  { value: "livestock", label: "Livestock", icon: Beef },
  { value: "farm", label: "Crop", icon: Wheat },
];

const EXPORT_FORMATS = [
  { value: "xlsx", label: "Excel", icon: FileSpreadsheet },
  { value: "pdf", label: "PDF", icon: FileText },
];

/* ---------------- Helpers ---------------- */
function capitalize(str) {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// Pivots the backend's long-format monthly rows into the wide shape
// LineChart expects: one row per month, one key per farm. Farms with no
// harvest logged in a given month are filled with 0 rather than left
// undefined, so lines stay continuous instead of showing gaps.
function buildMonthlyChartData(monthlyYieldRows, farmNames) {
  const byMonth = new Map();
  for (let m = 1; m <= 12; m++) {
    const row = { month: ANALYTICS_MONTH_LABELS[m - 1] };
    for (const farm of farmNames) row[farm] = 0;
    byMonth.set(m, row);
  }
  for (const r of monthlyYieldRows) {
    const entry = byMonth.get(r.month);
    if (entry) entry[r.farm] = r.harvested;
  }
  return Array.from(byMonth.values());
}

function ChartCard({ title, subtitle, children, height = 280 }) {
  return (
    <div className="border border-border bg-surface p-5">
      <div className="mb-4">
        <h3 className="font-display text-base tracking-tight text-foreground">
          {title}
        </h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-secondary">{subtitle}</p>
        )}
      </div>
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer>{children}</ResponsiveContainer>
      </div>
    </div>
  );
}

// value/options work off ids (null = "All Associations" / "All Farmers")
// instead of raw display strings, since the backend needs a real ObjectId.
// Shared by the association and farmer filters.
function SearchableFilter({ value, onChange, options, searchPlaceholder = "Search association…" }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
        setQuery("");
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const selected = options.find((o) => o.id === value) ?? options[0];

  const filtered = useMemo(() => {
    if (!query) return options;
    const q = query.toLowerCase();
    return options.filter((o) => o.name.toLowerCase().includes(q));
  }, [options, query]);

  return (
    <div ref={rootRef} className="relative w-full sm:w-64">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 border border-border bg-surface px-3 py-2 text-sm text-foreground hover:border-foreground"
      >
        <span className="truncate">{selected?.name}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-secondary" />
      </button>

      {open && (
        <div className="absolute z-20 mt-1 w-full border border-border bg-surface shadow-lg">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-secondary" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-secondary"
            />
          </div>
          <ul className="max-h-60 overflow-y-auto py-1">
            {filtered.length === 0 && (
              <li className="px-3 py-2 text-sm text-secondary">
                No matches found.
              </li>
            )}
            {filtered.map((option) => (
              <li key={option.id ?? "all"}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option.id);
                    setOpen(false);
                    setQuery("");
                  }}
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-muted"
                >
                  <span className="truncate">{option.name}</span>
                  {option.id === value && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-accent" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function FilterBar({
  year,
  onYearChange,
  period,
  onPeriodChange,
  association,
  onAssociationChange,
  associationOptions,
  farmer,
  onFarmerChange,
  farmerOptions,
}) {
  // A past year only supports the whole-year period.
  const periodOptions = ANALYTICS_PERIOD_OPTIONS.map((option) => ({
    ...option,
    disabled: year !== CURRENT_YEAR && option.value !== "year",
  }));
  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="w-full sm:w-32">
        <Select value={year} onChange={onYearChange} options={YEAR_OPTIONS} />
      </div>
      <div className="w-full sm:w-48">
        <Select
          value={period}
          onChange={onPeriodChange}
          options={periodOptions}
        />
      </div>
      <SearchableFilter
        value={association}
        onChange={onAssociationChange}
        options={associationOptions}
      />
      <SearchableFilter
        value={farmer}
        onChange={onFarmerChange}
        options={farmerOptions}
        searchPlaceholder="Search farmer…"
      />
    </div>
  );
}

function SectionHeader({ icon: Icon, title, onExport, isExporting }) {
  return (
    <div className="mb-4 mt-8 flex items-center justify-between gap-3 first:mt-0">
      <div className="flex items-center gap-3">
        <div className="grid h-9 w-9 place-items-center bg-accent-soft text-foreground">
          <Icon className="h-4 w-4 text-accent" />
        </div>
        <div>
          <h2 className="font-display text-xl tracking-tight text-foreground">
            {title}
          </h2>
        </div>
      </div>
      {onExport && (
        <ExportDropdown
          label="Generate Detailed Report"
          variant="outline"
          onExport={onExport}
          isExporting={isExporting}
        />
      )}
    </div>
  );
}

function DualSectionHeader({ left, right }) {
  return (
    <div className="mb-4 mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 first:mt-0">
      {[left, right].map((section, i) => (
        <div key={i} className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center bg-accent-soft text-foreground">
              <section.icon className="h-4 w-4 text-accent" />
            </div>
            <div>
              <h2 className="font-display text-xl tracking-tight text-foreground">
                {section.title}
              </h2>
            </div>
          </div>
          {section.onExport && (
            <ExportDropdown
              label="Generate Detailed Report"
              variant="outline"
              onExport={section.onExport}
              isExporting={section.isExporting}
            />
          )}
        </div>
      ))}
    </div>
  );
}

/* ---------------- Page ---------------- */
export function AnalyticsPage() {
  const [year, setYear] = useState(CURRENT_YEAR);
  const [period, setPeriod] = useState("month");
  const [associationId, setAssociationId] = useState(null); // null = All Associations
  const [farmerId, setFarmerId] = useState(null); // null = All Farmers
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportSection, setExportSection] = useState(null);
  const [exportError, setExportError] = useState(null);

  // Tracks which section's PDF is currently rendering — null when none is.
  // "all" | "equipment" | "livestock" | "farm" | null
  const [exportingSection, setExportingSection] = useState(null);

  const { data: associationsRes } = useAssociations({ all: true });

  const associationOptions = useMemo(() => {
    const list = associationsRes?.associations ?? [];
    return [
      ALL_ASSOCIATIONS_OPTION,
      ...list.map((a) => ({ id: a._id, name: a.name })),
    ];
  }, [associationsRes]);

  // The association's farmers when one is selected, all farmers otherwise.
  const { data: farmersRes } = useAnalyticsFarmers(associationId);
  const farmerOptions = useMemo(() => {
    const list = farmersRes?.farmers ?? [];
    return [
      ALL_FARMERS_OPTION,
      ...list.map((f) => ({ id: f._id, name: f.fullName, association: f.association })),
    ];
  }, [farmersRes]);
  const selectedFarmerAssociation = useRef(null);

  const onYearChange = (value) => {
    setYear(value);
    // Week and month only exist for the current year.
    if (value !== CURRENT_YEAR) setPeriod("year");
  };
  const onPeriodChange = (value) => {
    if (year !== CURRENT_YEAR && value !== "year") return;
    setPeriod(value);
  };
  const onFarmerChange = (id) => {
    setFarmerId(id);
    selectedFarmerAssociation.current = id
      ? farmerOptions.find((o) => o.id === id)?.association ?? null
      : null;
  };
  // A selected farmer outside the newly chosen association is cleared.
  const onAssociationChange = (id) => {
    setAssociationId(id);
    if (farmerId && id && String(selectedFarmerAssociation.current) !== String(id)) {
      setFarmerId(null);
      selectedFarmerAssociation.current = null;
    }
  };

  const filters = useMemo(
    () => ({
      year,
      period: year === CURRENT_YEAR ? period : "year",
      ...(associationId && { association: associationId }),
      ...(farmerId && { farmer: farmerId }),
    }),
    [year, period, associationId, farmerId],
  );

  const { data: analyticsRes, isLoading, isError } = useAnalytics(filters);
  const analytics = analyticsRes?.data;

  const equipmentStatus = useMemo(
    () =>
      (analytics?.equipment?.statusDistribution ?? []).map((s) => ({
        name: capitalize(s.name),
        value: s.value,
      })),
    [analytics],
  );

  const livestockHealth = useMemo(
    () =>
      (analytics?.livestock?.healthStatus ?? []).map((s) => ({
        name: capitalize(s.name),
        value: s.value,
      })),
    [analytics],
  );

  const cropStatus = useMemo(
    () =>
      // The backend sends each stage's key and label (newly planted is derived).
      (analytics?.farm?.cropStatus ?? []).map((s) => ({
        name: CROP_STAGE_LABEL[s.key] ?? capitalize(s.name),
        value: s.value,
        hex: CROP_STAGE_HEX[s.key],
      })),
    [analytics],
  );

  const yieldPerFarm = analytics?.farm?.yieldPerFarm ?? [];

  const monthlyYieldRows = analytics?.farm?.monthlyYieldTrend ?? [];
  const farmNames = useMemo(
    () => Array.from(new Set(monthlyYieldRows.map((r) => r.farm))),
    [monthlyYieldRows],
  );
  const monthlyFarmYield = useMemo(
    () => buildMonthlyChartData(monthlyYieldRows, farmNames),
    [monthlyYieldRows, farmNames],
  );

  const kpis = analytics?.kpis ?? {
    equipment: 0,
    livestock: 0,
    farm: 0,
    cropYield: 0,
  };

  // Single handler for every export button — section and format decide which
  // file the backend builds. Guards against double-clicks while one is running.
  const handleExport = async (section, format = "pdf") => {
    if (exportingSection) return false;
    setExportingSection(section);
    setExportError(null);
    try {
      if (format === "xlsx") {
        await downloadAnalyticsExcel(filters, section);
      } else {
        await downloadAnalyticsPdf(filters, section);
      }
      return true;
    } catch (err) {
      console.error(`Failed to export ${format}:`, err);
      setExportError("Failed to export report. Please try again.");
      return false;
    } finally {
      setExportingSection(null);
    }
  };

  if (isError) {
    return (
      <div>
        <PageHeader
          title="Analytics"
          subtitle="Consolidated report across equipment, livestock, farms, and crops."
        />
        <p className="mt-6 text-sm text-secondary">
          Couldn't load analytics data. Try refreshing the page.
        </p>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Analytics"
        subtitle="Consolidated report across equipment, livestock, farms, and crops."
        action={
          <Button
            variant="accent"
            disabled={isLoading || !!exportingSection}
            onClick={() => {
              setExportSection(null);
              setExportError(null);
              setExportModalOpen(true);
            }}
          >
            {exportingSection ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {exportingSection ? "Exporting…" : "Export Report"}
          </Button>
        }
      />

      <FilterBar
        year={year}
        onYearChange={onYearChange}
        period={filters.period}
        onPeriodChange={onPeriodChange}
        association={associationId}
        onAssociationChange={onAssociationChange}
        associationOptions={associationOptions}
        farmer={farmerId}
        onFarmerChange={onFarmerChange}
        farmerOptions={farmerOptions}
      />

      {isLoading ? (
        <div className="flex min-h-[400px] items-center justify-center">
          <div role="status" className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-accent" />
            <p className="text-sm text-secondary">Loading analytics…</p>
          </div>
        </div>
      ) : (
        <>
          {/* KPI row */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Equipment"
              value={kpis.equipment}
              icon={Tractor}
              color="blue"
            />
            <StatCard
              label="Livestock"
              value={kpis.livestock}
              icon={Beef}
              color="amber"
            />
            <StatCard
              label="Farms"
              value={kpis.farm}
              icon={Wheat}
              color="green"
            />
            <StatCard
              label="Crop Yield"
              value={kpis.cropYield.toLocaleString()}
              icon={Leaf}
              color="lime"
            />
          </div>

          {/* Equipment + Livestock, side by side */}
          <DualSectionHeader
            left={{
              icon: Tractor,
              title: "Equipment",
              onExport: (format) => handleExport("equipment", format),
              isExporting: exportingSection === "equipment",
            }}
            right={{
              icon: Beef,
              title: "Livestock",
              onExport: (format) => handleExport("livestock", format),
              isExporting: exportingSection === "livestock",
            }}
          />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ChartCard
              title="Status Distribution"
              subtitle="Current fleet condition."
            >
              <PieChart>
                <Pie
                  data={equipmentStatus}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={95}
                  label
                >
                  {equipmentStatus.map((_, i) => (
                    <Cell
                      key={i}
                      fill={
                        ANALYTICS_CHART_COLORS[
                          i % ANALYTICS_CHART_COLORS.length
                        ]
                      }
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ChartCard>
            <ChartCard
              title="Health Status"
              subtitle="Livestock health status."
            >
              <PieChart>
                <Pie
                  data={livestockHealth}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={95}
                  paddingAngle={2}
                  label
                >
                  {livestockHealth.map((_, i) => (
                    <Cell
                      key={i}
                      fill={
                        ANALYTICS_CHART_COLORS[
                          i % ANALYTICS_CHART_COLORS.length
                        ]
                      }
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ChartCard>
          </div>

          {/* Farm */}
          <SectionHeader
            icon={Wheat}
            title="Farm"
            onExport={(format) => handleExport("farm", format)}
            isExporting={exportingSection === "farm"}
          />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ChartCard
              title="Yield per Farm"
              subtitle="Quantity harvested per farm."
            >
              <BarChart data={yieldPerFarm}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="farm" tick={{ fontSize: 12 }} />
                <YAxis
                  tick={{ fontSize: 12 }}
                  label={{
                    value: "quantity",
                    angle: -90,
                    position: "insideLeft",
                    fontSize: 11,
                  }}
                />
                <Tooltip
                  formatter={(value, name, props) => [
                    `${value} (${props.payload.size} ha)`,
                    "Harvested",
                  ]}
                />
                <Bar
                  dataKey="harvested"
                  fill="#166534"
                  name="Harvested (quantity)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ChartCard>
            <ChartCard
              title="Crop Status"
              subtitle="Distribution across lifecycle."
            >
              <PieChart>
                <Pie
                  data={cropStatus}
                  dataKey="value"
                  nameKey="name"
                  outerRadius={95}
                  label
                >
                  {cropStatus.map((s, i) => (
                    <Cell
                      key={i}
                      fill={
                        s.hex ??
                        ANALYTICS_CHART_COLORS[
                          i % ANALYTICS_CHART_COLORS.length
                        ]
                      }
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ChartCard>
          </div>
          <div className="mt-4">
            <ChartCard
              title="Monthly Yield Trend"
              subtitle={`Quantity harvested per month, by farm (full year ${year}).`}
              height={320}
            >
              <LineChart data={monthlyFarmYield}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                {farmNames.map((farm, i) => (
                  <Line
                    key={farm}
                    type="monotone"
                    dataKey={farm}
                    stroke={
                      ANALYTICS_CHART_COLORS[i % ANALYTICS_CHART_COLORS.length]
                    }
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                ))}
              </LineChart>
            </ChartCard>
          </div>
        </>
      )}
      {exportModalOpen && (
        <ModalShell
          title={exportSection ? "Select Export Format" : "Export Report"}
          eyebrow={exportSection ? EXPORT_SECTIONS.find((section) => section.value === exportSection)?.label : "Analytics"}
          maxWidth="max-w-md"
          onClose={() => { if (!exportingSection) setExportModalOpen(false); }}
          footer={
            <Button
              variant="outline"
              disabled={!!exportingSection}
              onClick={() => {
                if (exportSection) {
                  setExportSection(null);
                  setExportError(null);
                } else {
                  setExportModalOpen(false);
                }
              }}
            >
              {exportSection ? "Back" : "Cancel"}
            </Button>
          }
        >
          <p className="text-sm text-secondary mb-4">
            {exportSection ? "Choose Excel or PDF to export your report." : "Choose which data to include in your report."}
          </p>
          {exportError && <p className="mb-4 rounded-md bg-red-50 dark:bg-danger-10 px-3 py-2 text-sm text-red-600 dark:text-danger">{exportError}</p>}
          <div className="grid grid-cols-2 gap-3">
            {exportSection ? EXPORT_FORMATS.map(({ value, label, icon: Icon }) => (
              <Button
                key={value}
                type="button"
                variant="outline"
                disabled={!!exportingSection}
                onClick={async () => {
                  if (await handleExport(exportSection, value)) setExportModalOpen(false);
                }}
              >
                <Icon className="h-4 w-4" /> {label}
              </Button>
            )) : EXPORT_SECTIONS.map(({ value, label, icon: Icon }) => (
              <Button key={value} type="button" variant="outline" onClick={() => setExportSection(value)}>
                <Icon className="h-4 w-4" /> {label}
              </Button>
            ))}
          </div>
        </ModalShell>
      )}
    </div>
  );
}

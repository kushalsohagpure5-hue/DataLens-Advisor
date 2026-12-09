import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { ColumnProfile, InferredType } from "../types/analytics";

interface ColumnProfileTableProps {
  columns: ColumnProfile[];
  totalRows: number;
}

const TYPE_FILTERS: Array<"All" | InferredType> = [
  "All",
  "Numeric",
  "Categorical",
  "Datetime",
  "Boolean",
  "Text",
];

function formatNumber(n: number | undefined): string {
  if (n === undefined || Number.isNaN(n)) return "—";
  if (Math.abs(n) >= 10000 || (Math.abs(n) > 0 && Math.abs(n) < 0.01)) {
    return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export function ColumnProfileTable({ columns, totalRows }: ColumnProfileTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"All" | InferredType>("All");

  const filteredColumns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return columns.filter((col) => {
      const matchesType = typeFilter === "All" || col.inferredType === typeFilter;
      const matchesSearch = !q || col.name.toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }, [columns, searchQuery, typeFilter]);

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { All: columns.length };
    for (const col of columns) {
      counts[col.inferredType] = (counts[col.inferredType] ?? 0) + 1;
    }
    return counts;
  }, [columns]);

  return (
    <section id="column-profile" className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            Column-by-Column Statistical Profile
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Automated type inference, missingness, uniqueness, and distribution metrics across{" "}
            <span className="font-mono tabular-nums">{columns.length}</span> columns and{" "}
            <span className="font-mono tabular-nums">{totalRows.toLocaleString()}</span> rows.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter columns..."
              aria-label="Filter columns by name"
              className="w-full sm:w-56 pl-9 pr-3 py-2 min-h-[40px] text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div
            role="tablist"
            aria-label="Filter by inferred data type"
            className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg overflow-x-auto"
          >
            {TYPE_FILTERS.map((t) => {
              const count = typeCounts[t] ?? 0;
              if (t !== "All" && count === 0) return null;
              const isActive = typeFilter === t;
              return (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setTypeFilter(t)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3 whitespace-nowrap">Column Name</th>
                <th className="px-4 py-3 whitespace-nowrap">Inferred Type</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Missing Values</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Unique Values</th>
                <th className="px-4 py-3 whitespace-nowrap">Basic Statistics &amp; Distribution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredColumns.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                    No columns match the current filter.
                  </td>
                </tr>
              ) : (
                filteredColumns.map((col) => {
                  const typeColorClass =
                    col.inferredType === "Numeric"
                      ? "text-blue-700"
                      : col.inferredType === "Datetime"
                      ? "text-indigo-700"
                      : col.inferredType === "Boolean"
                      ? "text-emerald-700"
                      : col.inferredType === "Text"
                      ? "text-amber-700"
                      : "text-slate-700";

                  return (
                    <tr key={col.name} className="hover:bg-slate-50/70 transition-colors align-top">
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-semibold text-slate-900">
                          {col.name}
                        </div>
                        {(col.isConstant || col.mixedTypeDetected || col.isHighCardinality) && (
                          <div className="mt-1 text-xs text-amber-700">
                            {[
                              col.isConstant ? "Constant" : null,
                              col.mixedTypeDetected ? "Mixed format" : null,
                              col.isHighCardinality ? "High cardinality" : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`text-xs font-semibold ${typeColorClass}`}>
                          {col.inferredType}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap font-mono text-xs tabular-nums">
                        <span
                          className={
                            col.missingPercent >= 30
                              ? "text-red-700 font-semibold"
                              : col.missingCount > 0
                              ? "text-amber-700 font-medium"
                              : "text-slate-700"
                          }
                        >
                          {col.missingCount.toLocaleString()}
                        </span>
                        <span className="text-slate-500 ml-1.5">
                          ({col.missingPercent.toFixed(1)}%)
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap font-mono text-xs tabular-nums text-slate-800">
                        {col.uniqueCount.toLocaleString()}
                        <span className="text-slate-400 ml-1.5">
                          / {col.nonNullCount.toLocaleString()}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-xs text-slate-700">
                        {col.inferredType === "Numeric" && col.min !== undefined ? (
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums">
                            <span>
                              <span className="text-slate-500 font-sans">Min:</span>{" "}
                              {formatNumber(col.min)}
                            </span>
                            <span>
                              <span className="text-slate-500 font-sans">Max:</span>{" "}
                              {formatNumber(col.max)}
                            </span>
                            <span>
                              <span className="text-slate-500 font-sans">Mean:</span>{" "}
                              {formatNumber(col.mean)}
                            </span>
                            <span>
                              <span className="text-slate-500 font-sans">Median:</span>{" "}
                              {formatNumber(col.median)}
                            </span>
                          </div>
                        ) : col.inferredType === "Datetime" && col.minDate ? (
                          <div className="font-mono tabular-nums">
                            <span className="text-slate-500 font-sans">Range:</span>{" "}
                            {col.minDate} to {col.maxDate}
                          </div>
                        ) : col.topValue !== undefined ? (
                          <div className="space-y-0.5">
                            <div>
                              <span className="text-slate-500">Top:</span>{" "}
                              <span className="font-mono text-slate-900">
                                &ldquo;{col.topValue.length > 36 ? `${col.topValue.slice(0, 36)}…` : col.topValue}&rdquo;
                              </span>{" "}
                              <span className="text-slate-500 font-mono tabular-nums">
                                ({col.topValueCount?.toLocaleString()})
                              </span>
                            </div>
                            {col.inferredType === "Text" && col.avgTextLength !== undefined && (
                              <div className="text-slate-500 font-mono tabular-nums">
                                Avg length: {col.avgTextLength} chars
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">No non-null values</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

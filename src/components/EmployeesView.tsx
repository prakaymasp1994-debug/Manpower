import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Download, ArrowUpDown, X } from 'lucide-react';
import { ATTENDANCE_STATUS_META, DailyEntry, Employee } from '../types';
import { downloadCsv, formatThaiDate } from '../utils/exportCsv';

interface EmployeesViewProps {
  employees: Employee[];
  selectedDate: string;
  recordsForDate: Record<string, DailyEntry>;
}

type SortField = 'employeeId' | 'name' | 'level' | 'section' | 'channel' | 'affiliation';

export const EmployeesView: React.FC<EmployeesViewProps> = ({
  employees,
  selectedDate,
  recordsForDate,
}) => {
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [sectionFilter, setSectionFilter] = useState('ALL');
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [affiliationFilter, setAffiliationFilter] = useState('ALL');
  const [sortField, setSortField] = useState<SortField>('employeeId');
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const selectAllRef = useRef<HTMLInputElement | null>(null);

  const departments = useMemo(
    () => Array.from(new Set(employees.map((e) => e.department).filter(Boolean))).sort(),
    [employees]
  );
  const sections = useMemo(
    () => Array.from(new Set(employees.map((e) => e.section).filter(Boolean))).sort(),
    [employees]
  );
  const channels = useMemo(
    () => Array.from(new Set(employees.map((e) => e.channel).filter(Boolean))).sort(),
    [employees]
  );
  const levels = useMemo(
    () => Array.from(new Set(employees.map((e) => e.level).filter(Boolean))).sort(),
    [employees]
  );
  const affiliations = useMemo(
    () => Array.from(new Set(employees.map((e) => e.affiliation).filter(Boolean))).sort(),
    [employees]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = employees.filter((emp) => {
      if (departmentFilter !== 'ALL' && emp.department !== departmentFilter) return false;
      if (sectionFilter !== 'ALL' && emp.section !== sectionFilter) return false;
      if (channelFilter !== 'ALL' && emp.channel !== channelFilter) return false;
      if (levelFilter !== 'ALL' && emp.level !== levelFilter) return false;
      if (affiliationFilter !== 'ALL' && emp.affiliation !== affiliationFilter) return false;
      if (q) {
        const text = [
          emp.level,
          emp.position,
          emp.employeeId,
          emp.name,
          emp.department,
          emp.section,
          emp.channel,
          emp.subChannel,
          emp.affiliation,
        ]
          .join(' ')
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const cmp = a[sortField].localeCompare(b[sortField], 'th');
      return sortAsc ? cmp : -cmp;
    });
  }, [
    employees,
    search,
    departmentFilter,
    sectionFilter,
    channelFilter,
    levelFilter,
    affiliationFilter,
    sortField,
    sortAsc,
  ]);

  const hasFilters =
    search.trim() !== '' ||
    departmentFilter !== 'ALL' ||
    sectionFilter !== 'ALL' ||
    channelFilter !== 'ALL' ||
    levelFilter !== 'ALL' ||
    affiliationFilter !== 'ALL';

  const clearFilters = () => {
    setSearch('');
    setDepartmentFilter('ALL');
    setSectionFilter('ALL');
    setChannelFilter('ALL');
    setLevelFilter('ALL');
    setAffiliationFilter('ALL');
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const filteredIds = useMemo(() => filtered.map((e) => e.employeeId), [filtered]);

  const selectedVisibleIds = useMemo(
    () => filteredIds.filter((id) => selectedIds.has(id)),
    [filteredIds, selectedIds]
  );

  const allVisibleSelected =
    filteredIds.length > 0 && selectedVisibleIds.length === filteredIds.length;
  const someVisibleSelected =
    selectedVisibleIds.length > 0 && !allVisibleSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  const toggleSelectOne = (employeeId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(employeeId)) {
        next.delete(employeeId);
      } else {
        next.add(employeeId);
      }
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        filteredIds.forEach((id) => next.delete(id));
      } else {
        filteredIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleExport = (onlySelected = false) => {
    const targetList = onlySelected
      ? filtered.filter((e) => selectedIds.has(e.employeeId))
      : filtered;
    const headers = [
      'Level',
      'ตำแหน่ง',
      'รหัสพนักงาน',
      'รายชื่อพนักงาน',
      'แผนก',
      'ส่วนงาน',
      'ช่องทางหลัก (Channel)',
      'ช่องทางย่อย',
      'สังกัด',
    ];
    const rows = targetList.map((e) => [
      e.level,
      e.position,
      e.employeeId,
      e.name,
      e.department,
      e.section,
      e.channel,
      e.subChannel,
      e.affiliation,
    ]);
    downloadCsv('atc-employees-directory.csv', headers, rows);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden">
        {/* Search and Filter Controls */}
        <div className="p-4 border-b border-slate-200/80 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหารหัสพนักงาน, รายชื่อ, ตำแหน่ง, แผนก, ช่องทาง..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0F5257] focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              />
            </div>

            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => handleExport(false)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>ส่งออกรายชื่อ CSV</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              aria-label="กรองตาม Level"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-[#0F5257] focus:outline-none"
            >
              <option value="ALL">ทุก Level</option>
              {levels.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>

            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="กรองตามแผนก"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-[#0F5257] focus:outline-none"
            >
              <option value="ALL">ทุกแผนก</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              aria-label="กรองตามส่วนงาน"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-[#0F5257] focus:outline-none"
            >
              <option value="ALL">ทุกส่วนงาน</option>
              {sections.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              aria-label="กรองตามช่องทางหลัก"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-[#0F5257] focus:outline-none"
            >
              <option value="ALL">ทุกช่องทางหลัก</option>
              {channels.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={affiliationFilter}
              onChange={(e) => setAffiliationFilter(e.target.value)}
              aria-label="กรองตามสังกัด"
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-[#0F5257] focus:outline-none"
            >
              <option value="ALL">ทุกสังกัด</option>
              {affiliations.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            <div className="ml-auto flex items-center gap-3 text-xs text-slate-500 tabular-nums">
              <span>
                พบ <strong className="text-slate-900">{filtered.length}</strong> จาก {employees.length} คน
              </span>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-teal-800 hover:underline font-medium"
                >
                  ล้างตัวกรอง
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Selection Bar */}
        {selectedVisibleIds.length > 0 && (
          <div className="px-5 py-2.5 border-b border-teal-200/80 bg-teal-50/70 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-teal-950 tabular-nums">
              เลือกพนักงานแล้ว {selectedVisibleIds.length} คน
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleExport(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-teal-800/20 bg-white hover:bg-teal-100/50 px-2.5 py-1 text-xs font-medium text-teal-900 transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>ส่งออก CSV ที่เลือก</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="text-xs font-medium text-teal-800 hover:text-teal-950 hover:underline px-2 py-1 whitespace-nowrap"
              >
                ยกเลิกการเลือก
              </button>
            </div>
          </div>
        )}

        {/* Full 9-column Employee Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1140px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="py-3 pl-5 pr-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('level')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>Level</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" />
                  </button>
                </th>
                <th className="py-3 px-3">ตำแหน่ง</th>
                <th className="py-3 px-3">
                  <div className="inline-flex items-center gap-2.5">
                    <input
                      ref={selectAllRef}
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      disabled={filtered.length === 0}
                      aria-label="เลือกพนักงานทั้งหมด"
                      className="h-4 w-4 rounded border-slate-300 accent-[#0F5257] cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => toggleSort('employeeId')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>รหัสพนักงาน</span>
                      <ArrowUpDown className="h-3 w-3 opacity-60" />
                    </button>
                  </div>
                </th>
                <th className="py-3 px-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>รายชื่อพนักงาน</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" />
                  </button>
                </th>
                <th className="py-3 px-3">แผนก</th>
                <th className="py-3 px-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('section')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>ส่วนงาน</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" />
                  </button>
                </th>
                <th className="py-3 px-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('channel')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>ช่องทางหลัก (Channel)</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" />
                  </button>
                </th>
                <th className="py-3 px-3">ช่องทางย่อย</th>
                <th className="py-3 pl-3 pr-5">
                  <button
                    type="button"
                    onClick={() => toggleSort('affiliation')}
                    className="inline-flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>สังกัด</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center">
                    <div className="text-sm font-medium text-slate-700">
                      ไม่พบข้อมูลพนักงานที่ตรงกับเงื่อนไขการค้นหา
                    </div>
                    {hasFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="mt-3 px-4 py-2 text-xs font-medium text-white bg-[#0F5257] hover:bg-[#0B3D3E] rounded-lg transition-colors"
                      >
                        แสดงพนักงานทั้งหมด
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => {
                  const isChecked = selectedIds.has(emp.employeeId);
                  return (
                    <tr
                      key={emp.id}
                      onClick={() => setSelectedEmployee(emp)}
                      className={`cursor-pointer transition-colors ${
                        isChecked ? 'bg-teal-50/60 hover:bg-teal-50/80' : 'hover:bg-teal-50/35'
                      }`}
                    >
                      <td className="py-3 pl-5 pr-3 font-mono text-xs font-semibold text-[#0F5257] whitespace-nowrap">
                        {emp.level}
                      </td>
                      <td className="py-3 px-3 text-[13px] text-slate-700 max-w-[220px] truncate">
                        {emp.position}
                      </td>
                      <td
                        className="py-3 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <label className="inline-flex items-center gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectOne(emp.employeeId)}
                            aria-label={`เลือก ${emp.employeeId} ${emp.name}`}
                            className="h-4 w-4 rounded border-slate-300 accent-[#0F5257] cursor-pointer"
                          />
                          <span>{emp.employeeId}</span>
                        </label>
                      </td>
                    <td className="py-3 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {emp.name}
                    </td>
                    <td className="py-3 px-3 text-[13px] text-slate-600 whitespace-nowrap">
                      {emp.department}
                    </td>
                    <td className="py-3 px-3 text-[13px] text-slate-800 font-medium whitespace-nowrap">
                      {emp.section}
                    </td>
                    <td className="py-3 px-3 text-[13px] text-teal-900 font-medium whitespace-nowrap">
                      {emp.channel}
                    </td>
                    <td className="py-3 px-3 text-[13px] text-slate-600 whitespace-nowrap">
                      {emp.subChannel}
                    </td>
                      <td className="py-3 pl-3 pr-5 text-[13px] text-slate-600 whitespace-nowrap">
                        {emp.affiliation}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Employee Detail Slide-Over */}
      {selectedEmployee && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/35"
            onClick={() => setSelectedEmployee(null)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <div className="font-mono text-xs text-teal-800 font-medium tabular-nums">
                  {selectedEmployee.employeeId} · {selectedEmployee.level}
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mt-1">
                  {selectedEmployee.name}
                </h3>
                <p className="text-sm text-slate-500 mt-0.5">{selectedEmployee.position}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmployee(null)}
                aria-label="ปิดรายละเอียด"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 flex-1 overflow-y-auto space-y-6">
              <div>
                <div className="text-xs font-semibold text-slate-500 mb-3">
                  ข้อมูลสังกัดและโครงสร้างงาน
                </div>
                <dl className="divide-y divide-slate-100 border-t border-b border-slate-100 text-sm">
                  {[
                    ['Level', selectedEmployee.level],
                    ['ตำแหน่ง', selectedEmployee.position],
                    ['รหัสพนักงาน', selectedEmployee.employeeId],
                    ['แผนก', selectedEmployee.department],
                    ['ส่วนงาน', selectedEmployee.section],
                    ['ช่องทางหลัก (Channel)', selectedEmployee.channel],
                    ['ช่องทางย่อย', selectedEmployee.subChannel],
                    ['สังกัด', selectedEmployee.affiliation],
                  ].map(([label, value]) => (
                    <div key={label} className="py-2.5 flex justify-between gap-4">
                      <dt className="text-slate-500 shrink-0">{label}</dt>
                      <dd className="text-slate-900 font-medium text-right">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-500 mb-2">
                  สถานะเช็คลิสต์ประจำวันที่เลือก
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-4">
                  <div className="text-xs text-slate-500">{formatThaiDate(selectedDate)}</div>
                  {(() => {
                    const entry = recordsForDate[selectedEmployee.employeeId];
                    const st = entry?.status ?? 'unchecked';
                    const meta = ATTENDANCE_STATUS_META[st];
                    return (
                      <div className="mt-2">
                        <div className={`text-sm font-semibold ${meta.textClass}`}>
                          {meta.label}
                        </div>
                        <div className="text-xs text-slate-600 mt-1">
                          {entry?.note ? `หมายเหตุ: ${entry.note}` : 'ไม่มีหมายเหตุเพิ่มเติม'}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

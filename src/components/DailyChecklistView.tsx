import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Search,
  Download,
  CheckCheck,
  RotateCcw,
} from 'lucide-react';
import {
  ATTENDANCE_STATUS_META,
  AttendanceStatus,
  DailyEntry,
  Employee,
} from '../types';
import {
  downloadCsv,
  formatThaiDate,
  getTodayDateString,
  shiftDateString,
} from '../utils/exportCsv';

interface DailyChecklistViewProps {
  employees: Employee[];
  selectedDate: string;
  onChangeDate: (date: string) => void;
  recordsForDate: Record<string, DailyEntry>;
  onUpdateStatus: (employeeId: string, status: AttendanceStatus) => void;
  onUpdateNote: (employeeId: string, note: string) => void;
  onBulkSetStatus: (employeeIds: string[], status: AttendanceStatus) => void;
  onResetDate: () => void;
}

const SELECTABLE_STATUSES: AttendanceStatus[] = ['present', 'wfh', 'late', 'leave', 'off'];

export const DailyChecklistView: React.FC<DailyChecklistViewProps> = ({
  employees,
  selectedDate,
  onChangeDate,
  recordsForDate,
  onUpdateStatus,
  onUpdateNote,
  onBulkSetStatus,
  onResetDate,
}) => {
  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState('ALL');
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [affiliationFilter, setAffiliationFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AttendanceStatus>('ALL');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const selectAllRef = useRef<HTMLInputElement | null>(null);

  const today = getTodayDateString();

  const sections = useMemo(
    () => Array.from(new Set(employees.map((e) => e.section).filter(Boolean))).sort(),
    [employees]
  );
  const channels = useMemo(
    () => Array.from(new Set(employees.map((e) => e.channel).filter(Boolean))).sort(),
    [employees]
  );
  const affiliations = useMemo(
    () => Array.from(new Set(employees.map((e) => e.affiliation).filter(Boolean))).sort(),
    [employees]
  );

  const getEmployeeStatus = (employeeId: string): AttendanceStatus => {
    return recordsForDate[employeeId]?.status ?? 'unchecked';
  };

  const getEmployeeNote = (employeeId: string): string => {
    return recordsForDate[employeeId]?.note ?? '';
  };

  const summary = useMemo(() => {
    const counts: Record<AttendanceStatus, number> = {
      present: 0,
      wfh: 0,
      late: 0,
      leave: 0,
      off: 0,
      unchecked: 0,
    };
    employees.forEach((emp) => {
      const st = recordsForDate[emp.employeeId]?.status ?? 'unchecked';
      counts[st] += 1;
    });
    const total = employees.length;
    const activeOnDuty = counts.present + counts.wfh + counts.late;
    const absentOrOff = counts.leave + counts.off;
    const attendanceRate = total > 0 ? Math.round((activeOnDuty / total) * 100) : 0;
    return { counts, total, activeOnDuty, absentOrOff, attendanceRate };
  }, [employees, recordsForDate]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      if (sectionFilter !== 'ALL' && emp.section !== sectionFilter) return false;
      if (channelFilter !== 'ALL' && emp.channel !== channelFilter) return false;
      if (affiliationFilter !== 'ALL' && emp.affiliation !== affiliationFilter) return false;
      const st = recordsForDate[emp.employeeId]?.status ?? 'unchecked';
      if (statusFilter !== 'ALL' && st !== statusFilter) return false;
      if (q) {
        const haystack = [
          emp.employeeId,
          emp.name,
          emp.position,
          emp.department,
          emp.section,
          emp.channel,
          emp.subChannel,
          emp.affiliation,
          emp.level,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    employees,
    search,
    sectionFilter,
    channelFilter,
    affiliationFilter,
    statusFilter,
    recordsForDate,
  ]);

  const hasActiveFilters =
    search.trim() !== '' ||
    sectionFilter !== 'ALL' ||
    channelFilter !== 'ALL' ||
    affiliationFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  const clearFilters = () => {
    setSearch('');
    setSectionFilter('ALL');
    setChannelFilter('ALL');
    setAffiliationFilter('ALL');
    setStatusFilter('ALL');
  };

  const filteredEmployeeIds = useMemo(
    () => filteredEmployees.map((e) => e.employeeId),
    [filteredEmployees]
  );

  const selectedVisibleIds = useMemo(
    () => filteredEmployeeIds.filter((id) => selectedIds.has(id)),
    [filteredEmployeeIds, selectedIds]
  );

  const allVisibleSelected =
    filteredEmployeeIds.length > 0 &&
    selectedVisibleIds.length === filteredEmployeeIds.length;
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
        filteredEmployeeIds.forEach((id) => next.delete(id));
      } else {
        filteredEmployeeIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const handleExportDailyCsv = (onlySelected = false) => {
    const targetList = onlySelected
      ? filteredEmployees.filter((e) => selectedIds.has(e.employeeId))
      : filteredEmployees;
    const headers = [
      'วันที่',
      'รหัสพนักงาน',
      'รายชื่อพนักงาน',
      'Level',
      'ตำแหน่ง',
      'แผนก',
      'ส่วนงาน',
      'ช่องทางหลัก (Channel)',
      'ช่องทางย่อย',
      'สังกัด',
      'สถานะปฏิบัติงาน',
      'หมายเหตุ',
    ];
    const rows = targetList.map((emp) => {
      const st = getEmployeeStatus(emp.employeeId);
      return [
        selectedDate,
        emp.employeeId,
        emp.name,
        emp.level,
        emp.position,
        emp.department,
        emp.section,
        emp.channel,
        emp.subChannel,
        emp.affiliation,
        ATTENDANCE_STATUS_META[st].label,
        getEmployeeNote(emp.employeeId),
      ];
    });
    downloadCsv(`atc-checklist-${selectedDate}.csv`, headers, rows);
  };

  return (
    <div className="space-y-6">
      {/* Date Control Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white border border-slate-200/80 rounded-xl px-5 py-4">
        <div>
          <div className="text-xs font-medium text-teal-800">ประจำวันที่</div>
          <div className="text-lg font-semibold text-slate-900 mt-0.5">
            {formatThaiDate(selectedDate)}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50/70 p-0.5">
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateString(selectedDate, -1))}
              aria-label="วันก่อนหน้า"
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-white rounded-md transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="relative flex items-center px-2">
              <Calendar className="h-4 w-4 text-teal-700 mr-2 shrink-0 pointer-events-none" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) onChangeDate(e.target.value);
                }}
                aria-label="เลือกวันที่เช็คลิสต์"
                className="bg-transparent text-sm font-mono tabular-nums text-slate-900 focus:outline-none py-1"
              />
            </div>
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateString(selectedDate, 1))}
              aria-label="วันถัดไป"
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-white rounded-md transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {selectedDate !== today && (
            <button
              type="button"
              onClick={() => onChangeDate(today)}
              className="px-3.5 py-2 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap"
            >
              กลับไปวันนี้
            </button>
          )}
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`text-left bg-white rounded-xl p-5 border transition-colors ${
            statusFilter === 'ALL'
              ? 'border-[#0F5257] ring-1 ring-[#0F5257]/15'
              : 'border-slate-200/80 hover:border-slate-300'
          }`}
        >
          <div className="text-xs font-medium text-slate-500">กำลังคนทั้งหมด</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold text-slate-900 tabular-nums">
              {summary.total}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">100%</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            เช็คชื่อแล้ว {summary.total - summary.counts.unchecked} / {summary.total} คน
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'present' ? 'ALL' : 'present')}
          className={`text-left bg-white rounded-xl p-5 border transition-colors ${
            statusFilter === 'present'
              ? 'border-[#0F5257] ring-1 ring-[#0F5257]/15'
              : 'border-slate-200/80 hover:border-slate-300'
          }`}
        >
          <div className="text-xs font-medium text-slate-500">พร้อมปฏิบัติงาน</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold text-[#0F5257] tabular-nums">
              {summary.activeOnDuty}
            </span>
            <span className="text-xs font-medium text-teal-800 tabular-nums">
              {summary.attendanceRate}%
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            มางาน {summary.counts.present} · WFH {summary.counts.wfh} · สาย {summary.counts.late}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'leave' ? 'ALL' : 'leave')}
          className={`text-left bg-white rounded-xl p-5 border transition-colors ${
            statusFilter === 'leave'
              ? 'border-rose-600 ring-1 ring-rose-600/15'
              : 'border-slate-200/80 hover:border-slate-300'
          }`}
        >
          <div className="text-xs font-medium text-slate-500">ลางาน / วันหยุด</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold text-rose-700 tabular-nums">
              {summary.absentOrOff}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              {summary.total > 0 ? Math.round((summary.absentOrOff / summary.total) * 100) : 0}%
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            ลางาน {summary.counts.leave} · วันหยุด {summary.counts.off}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'unchecked' ? 'ALL' : 'unchecked')}
          className={`text-left bg-white rounded-xl p-5 border transition-colors ${
            statusFilter === 'unchecked'
              ? 'border-amber-600 ring-1 ring-amber-600/15'
              : 'border-slate-200/80 hover:border-slate-300'
          }`}
        >
          <div className="text-xs font-medium text-slate-500">ยังไม่เช็คชื่อ / มาสาย</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-semibold text-amber-700 tabular-nums">
              {summary.counts.unchecked}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">รอตรวจ</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            มาสาย {summary.counts.late} คน · รอเช็ค {summary.counts.unchecked} คน
          </div>
        </button>
      </div>

      {/* Main Checklist Table Surface */}
      <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden">
        {/* Filter & Search Toolbar */}
        <div className="p-4 border-b border-slate-200/80 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาชื่อ, รหัสพนักงาน, ตำแหน่ง หรือช่องทาง..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0F5257] focus:outline-none focus:ring-2 focus:ring-teal-700/15 transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value)}
                aria-label="กรองตามส่วนงาน"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0F5257] focus:outline-none"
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
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0F5257] focus:outline-none"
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
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0F5257] focus:outline-none"
              >
                <option value="ALL">ทุกสังกัด</option>
                {affiliations.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | AttendanceStatus)}
                aria-label="กรองตามสถานะ"
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-[#0F5257] focus:outline-none"
              >
                <option value="ALL">ทุกสถานะ</option>
                <option value="present">มาปฏิบัติงาน</option>
                <option value="wfh">WFH</option>
                <option value="late">มาสาย</option>
                <option value="leave">ลางาน</option>
                <option value="off">วันหยุด</option>
                <option value="unchecked">ยังไม่เช็คชื่อ</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums">
              <span>
                แสดง <strong className="text-slate-800">{filteredEmployees.length}</strong> จาก{' '}
                {employees.length} คน
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-teal-800 hover:underline font-medium"
                >
                  ล้างตัวกรอง
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={filteredEmployees.length === 0}
                onClick={() =>
                  onBulkSetStatus(
                    filteredEmployees.map((e) => e.employeeId),
                    'present'
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-teal-800/25 bg-teal-50/80 hover:bg-teal-100/80 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-teal-900 transition-colors whitespace-nowrap"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>เช็คมางานทั้งหมดที่แสดง</span>
              </button>

              <button
                type="button"
                onClick={onResetDate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>รีเซ็ตวันนี้</span>
              </button>

              <button
                type="button"
                disabled={filteredEmployees.length === 0}
                onClick={() => handleExportDailyCsv(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>ส่งออก CSV</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bulk Selection Action Bar */}
        {selectedVisibleIds.length > 0 && (
          <div className="px-5 py-3 border-b border-teal-200/80 bg-teal-50/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs text-teal-950 tabular-nums">
              <span className="font-semibold">
                เลือกแล้ว {selectedVisibleIds.length} คน
              </span>
              <span aria-hidden="true" className="text-teal-700/40">
                ·
              </span>
              <span className="text-teal-800">ตั้งสถานะพร้อมกัน:</span>
              <div className="inline-flex flex-wrap items-center gap-1">
                {SELECTABLE_STATUSES.map((st) => {
                  const meta = ATTENDANCE_STATUS_META[st];
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onBulkSetStatus(selectedVisibleIds, st)}
                      className="px-2.5 py-1 text-xs font-medium rounded-md border border-teal-800/20 bg-white hover:bg-[#0F5257] hover:text-white hover:border-[#0F5257] text-teal-900 transition-colors whitespace-nowrap"
                    >
                      {meta.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleExportDailyCsv(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-teal-800/20 bg-white hover:bg-teal-100/50 px-2.5 py-1 text-xs font-medium text-teal-900 transition-colors whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>ส่งออกที่เลือก</span>
              </button>
              <button
                type="button"
                onClick={clearSelection}
                className="text-xs font-medium text-teal-800 hover:text-teal-950 hover:underline px-2 py-1 whitespace-nowrap"
              >
                ยกเลิกการเลือก
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1020px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                <th className="py-3 pl-5 pr-2 w-[44px]">
                  <input
                    ref={selectAllRef}
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAllVisible}
                    disabled={filteredEmployees.length === 0}
                    aria-label="เลือกพนักงานทั้งหมด"
                    className="h-4 w-4 rounded border-slate-300 accent-[#0F5257] cursor-pointer align-middle"
                  />
                </th>
                <th className="py-3 pl-2 pr-3 w-[112px]">รหัสพนักงาน</th>
                <th className="py-3 px-3">รายชื่อพนักงาน / ตำแหน่ง</th>
                <th className="py-3 px-3">ส่วนงาน / แผนก</th>
                <th className="py-3 px-3">ช่องทางหลัก / ย่อย</th>
                <th className="py-3 px-3">สังกัด</th>
                <th className="py-3 px-3 w-[290px]">สถานะรายวัน</th>
                <th className="py-3 pl-3 pr-5 w-[190px]">หมายเหตุ / กะงาน</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <div className="text-sm font-medium text-slate-700">
                      ไม่พบรายชื่อพนักงานที่ตรงกับเงื่อนไข
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      ลองปรับคำค้นหาหรือล้างตัวกรองเพื่อดูรายชื่อทั้งหมด
                    </div>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="mt-3 px-4 py-2 text-xs font-medium text-white bg-[#0F5257] hover:bg-[#0B3D3E] rounded-lg transition-colors"
                      >
                        ล้างตัวกรองทั้งหมด
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => {
                  const currentStatus = getEmployeeStatus(emp.employeeId);
                  const currentNote = getEmployeeNote(emp.employeeId);
                  const isChecked = selectedIds.has(emp.employeeId);
                  return (
                    <tr
                      key={emp.id}
                      className={`transition-colors align-middle ${
                        isChecked ? 'bg-teal-50/60 hover:bg-teal-50/80' : 'hover:bg-teal-50/25'
                      }`}
                    >
                      <td className="py-3 pl-5 pr-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectOne(emp.employeeId)}
                          aria-label={`เลือก ${emp.employeeId} ${emp.name}`}
                          className="h-4 w-4 rounded border-slate-300 accent-[#0F5257] cursor-pointer align-middle"
                        />
                      </td>
                      <td className="py-3 pl-2 pr-3 font-mono text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                        <div>{emp.employeeId}</div>
                        <div className="text-[11px] text-slate-400 font-sans mt-0.5">
                          {emp.level}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-900 leading-snug">
                          {emp.name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 leading-snug">
                          {emp.position}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-slate-800 font-medium text-[13px]">
                          {emp.section}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{emp.department}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-teal-900 font-medium text-[13px]">
                          {emp.channel}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{emp.subChannel}</div>
                      </td>
                      <td className="py-3 px-3 text-[13px] text-slate-600 whitespace-nowrap">
                        {emp.affiliation}
                      </td>
                      <td className="py-3 px-3">
                        <div
                          role="group"
                          aria-label={`สถานะของ ${emp.name}`}
                          className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100/90"
                        >
                          {SELECTABLE_STATUSES.map((st) => {
                            const meta = ATTENDANCE_STATUS_META[st];
                            const isSelected = currentStatus === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => onUpdateStatus(emp.employeeId, st)}
                                title={meta.label}
                                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                                  isSelected
                                    ? meta.activeClass
                                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-white'
                                }`}
                              >
                                {meta.shortLabel}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-3 pl-3 pr-5">
                        <input
                          type="text"
                          value={currentNote}
                          onChange={(e) => onUpdateNote(emp.employeeId, e.target.value)}
                          placeholder="เพิ่มหมายเหตุ..."
                          aria-label={`หมายเหตุสำหรับ ${emp.name}`}
                          className="w-full rounded-md border border-transparent hover:border-slate-200 focus:border-[#0F5257] bg-transparent focus:bg-white px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 focus:outline-none transition-colors"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

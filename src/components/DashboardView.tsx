import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  ATTENDANCE_STATUS_META,
  AttendanceStatus,
  DailyEntry,
  Employee,
} from '../types';
import { formatThaiDate } from '../utils/exportCsv';

interface DashboardViewProps {
  employees: Employee[];
  selectedDate: string;
  recordsForDate: Record<string, DailyEntry>;
}

const TEAL_CHART_PALETTE = [
  '#0B3D3E',
  '#0F766E',
  '#14B8A6',
  '#0284C7',
  '#475569',
  '#0D9488',
  '#334155',
];

function groupByKey(
  employees: Employee[],
  key: keyof Pick<Employee, 'section' | 'channel' | 'level' | 'affiliation' | 'department'>
): Array<{ name: string; count: number; percent: number }> {
  const map = new Map<string, number>();
  employees.forEach((emp) => {
    const val = emp[key]?.trim() || 'ไม่ระบุ';
    map.set(val, (map.get(val) ?? 0) + 1);
  });
  const total = employees.length || 1;
  return Array.from(map.entries())
    .map(([name, count]) => ({
      name,
      count,
      percent: Math.round((count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'th'));
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  employees,
  selectedDate,
  recordsForDate,
}) => {
  const sectionData = useMemo(() => groupByKey(employees, 'section'), [employees]);
  const channelData = useMemo(() => groupByKey(employees, 'channel'), [employees]);
  const levelData = useMemo(() => groupByKey(employees, 'level'), [employees]);
  const affiliationData = useMemo(() => groupByKey(employees, 'affiliation'), [employees]);

  const attendanceSummary = useMemo(() => {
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
    const onDuty = counts.present + counts.wfh + counts.late;
    const total = employees.length;
    const rate = total > 0 ? Math.round((onDuty / total) * 100) : 0;
    return { counts, onDuty, total, rate };
  }, [employees, recordsForDate]);

  if (employees.length === 0) {
    return (
      <div className="bg-white border border-slate-200/80 rounded-xl p-12 text-center">
        <div className="text-base font-semibold text-slate-800">ยังไม่มีข้อมูลพนักงาน</div>
        <div className="text-sm text-slate-500 mt-1">
          กรุณาซิงค์ข้อมูลจาก Google Sheet หรือกลับไปใช้ข้อมูลตัวอย่างเพื่อดูแดชบอร์ดสรุปกำลังคน
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">พนักงานทั้งหมดในระบบ</div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
            {employees.length}
            <span className="text-sm font-normal text-slate-500 ml-1.5">คน</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            ครอบคลุม {affiliationData.length} สังกัด
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">พร้อมปฏิบัติงาน (ตามวันที่เลือก)</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-semibold text-[#0F5257] tabular-nums">
              {attendanceSummary.onDuty}
            </span>
            <span className="text-sm font-medium text-teal-700 tabular-nums">
              ({attendanceSummary.rate}%)
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 truncate">
            {formatThaiDate(selectedDate)}
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">จำนวนส่วนงาน</div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
            {sectionData.length}
            <span className="text-sm font-normal text-slate-500 ml-1.5">ส่วนงาน</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 truncate">
            ใหญ่ที่สุด: {sectionData[0]?.name} ({sectionData[0]?.count} คน)
          </div>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">จำนวนช่องทางหลัก (Channel)</div>
          <div className="mt-2 text-3xl font-semibold text-slate-900 tabular-nums">
            {channelData.length}
            <span className="text-sm font-normal text-slate-500 ml-1.5">ช่องทาง</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 truncate">
            หลักที่สุด: {channelData[0]?.name} ({channelData[0]?.count} คน)
          </div>
        </div>
      </div>

      {/* Primary Charts Row: By Section & By Main Channel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Chart 1: Headcount by Section */}
        <section className="xl:col-span-7 bg-white border border-slate-200/80 rounded-xl p-6 flex flex-col">
          <div className="flex items-baseline justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                จำนวนพนักงานแยกตามส่วนงาน
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                เปรียบเทียบอัตรากำลังคนในแต่ละส่วนงาน (หน่วย: คน)
              </p>
            </div>
            <div className="text-xs text-slate-500 tabular-nums shrink-0">
              รวม {employees.length} คน
            </div>
          </div>

          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sectionData}
                margin={{ top: 12, right: 16, left: -12, bottom: 16 }}
                barCategoryGap="28%"
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#334155', fontSize: 12 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                  interval={0}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F0FDFA' }}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    boxShadow: '0 6px 18px rgba(15,23,42,0.08)',
                    fontSize: '13px',
                  }}
                  formatter={(value: unknown) => [`${value} คน`, 'จำนวนพนักงาน']}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={56}>
                  {sectionData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={idx === 0 ? '#0B3D3E' : idx === 1 ? '#0F766E' : '#14B8A6'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {sectionData.map((item) => (
              <div key={item.name} className="min-w-0">
                <div className="text-xs text-slate-500 truncate">{item.name}</div>
                <div className="text-sm font-semibold text-slate-900 tabular-nums mt-0.5">
                  {item.count} คน{' '}
                  <span className="text-xs font-normal text-slate-400">({item.percent}%)</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Chart 2: Headcount by Main Channel */}
        <section className="xl:col-span-5 bg-white border border-slate-200/80 rounded-xl p-6 flex flex-col">
          <div className="flex items-baseline justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                จำนวนพนักงานแยกตามช่องทางหลัก
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                สัดส่วนกำลังคนราย Channel ทั้งหมด
              </p>
            </div>
            <div className="text-xs text-slate-500 tabular-nums shrink-0">
              {channelData.length} ช่องทาง
            </div>
          </div>

          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={channelData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={90}
                  paddingAngle={2}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                >
                  {channelData.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={TEAL_CHART_PALETTE[idx % TEAL_CHART_PALETTE.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    boxShadow: '0 6px 18px rgba(15,23,42,0.08)',
                    fontSize: '13px',
                  }}
                  formatter={(value: unknown) => [`${value} คน`, 'จำนวนพนักงาน']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 space-y-2.5 flex-1">
            {channelData.map((item, idx) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{
                      backgroundColor: TEAL_CHART_PALETTE[idx % TEAL_CHART_PALETTE.length],
                    }}
                    aria-hidden="true"
                  />
                  <span className="text-slate-700 truncate">{item.name}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0 tabular-nums">
                  <span className="font-semibold text-slate-900">{item.count} คน</span>
                  <span className="text-xs text-slate-400 w-10 text-right">
                    {item.percent}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Secondary Breakdown Row: Affiliation & Level + Daily Attendance Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Affiliation Breakdown */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900">สรุปกำลังคนตามสังกัด</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">จำนวนพนักงานแยกตามพื้นที่และต้นสังกัด</p>
          <div className="space-y-3.5">
            {affiliationData.map((item) => (
              <div key={item.name}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700 truncate">{item.name}</span>
                  <span className="text-slate-600 tabular-nums shrink-0 ml-2">
                    {item.count} คน ({item.percent}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0F5257]"
                    style={{ width: `${Math.max(item.percent, 4)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Level Breakdown */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900">โครงสร้างระดับพนักงาน (Level)</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">สัดส่วนพนักงานในแต่ละระดับตำแหน่ง</p>
          <div className="space-y-3.5">
            {levelData.map((item) => (
              <div key={item.name}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-mono font-semibold text-slate-800">{item.name}</span>
                  <span className="text-slate-600 tabular-nums">
                    {item.count} คน ({item.percent}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-teal-600"
                    style={{ width: `${Math.max(item.percent, 4)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Today's Checklist Distribution */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900">สรุปสถานะเช็คลิสต์รายวัน</h3>
          <p className="text-xs text-slate-500 mt-0.5 mb-4 truncate">
            {formatThaiDate(selectedDate)}
          </p>
          <div className="space-y-3">
            {(['present', 'wfh', 'late', 'leave', 'off', 'unchecked'] as AttendanceStatus[]).map(
              (st) => {
                const count = attendanceSummary.counts[st];
                const pct =
                  employees.length > 0 ? Math.round((count / employees.length) * 100) : 0;
                const meta = ATTENDANCE_STATUS_META[st];
                return (
                  <div key={st}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-700">{meta.label}</span>
                      <span className="text-slate-600 tabular-nums">
                        {count} คน ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${count > 0 ? Math.max(pct, 4) : 0}%`,
                          backgroundColor: meta.barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

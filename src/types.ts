export type NavTab = 'checklist' | 'dashboard' | 'employees' | 'sync';

export interface Employee {
  id: string;
  level: string;
  position: string;
  employeeId: string;
  name: string;
  department: string;
  section: string;
  channel: string;
  subChannel: string;
  affiliation: string;
}

export type AttendanceStatus = 'present' | 'wfh' | 'late' | 'leave' | 'off' | 'unchecked';

export interface DailyEntry {
  status: AttendanceStatus;
  note: string;
  updatedAt: string;
}

export type DailyRecordsByDate = Record<string, Record<string, DailyEntry>>;

export interface SheetConfig {
  scriptUrl: string;
  secretKey: string;
  lastSyncedAt: string | null;
  sourceMode: 'mock' | 'sheet';
}

export const ATTENDANCE_STATUS_META: Record<
  AttendanceStatus,
  {
    label: string;
    shortLabel: string;
    activeClass: string;
    textClass: string;
    barColor: string;
  }
> = {
  present: {
    label: 'มาปฏิบัติงาน',
    shortLabel: 'มางาน',
    activeClass: 'bg-[#0F5257] text-white border-[#0F5257]',
    textClass: 'text-teal-800',
    barColor: '#0F5257',
  },
  wfh: {
    label: 'ทำงานที่บ้าน (WFH)',
    shortLabel: 'WFH',
    activeClass: 'bg-sky-700 text-white border-sky-700',
    textClass: 'text-sky-700',
    barColor: '#0369A1',
  },
  late: {
    label: 'มาสาย',
    shortLabel: 'สาย',
    activeClass: 'bg-amber-600 text-white border-amber-600',
    textClass: 'text-amber-700',
    barColor: '#D97706',
  },
  leave: {
    label: 'ลางาน',
    shortLabel: 'ลา',
    activeClass: 'bg-rose-600 text-white border-rose-600',
    textClass: 'text-rose-700',
    barColor: '#E11D48',
  },
  off: {
    label: 'วันหยุด',
    shortLabel: 'หยุด',
    activeClass: 'bg-slate-600 text-white border-slate-600',
    textClass: 'text-slate-600',
    barColor: '#64748B',
  },
  unchecked: {
    label: 'ยังไม่เช็คชื่อ',
    shortLabel: 'รอเช็ค',
    activeClass: 'bg-slate-200 text-slate-800 border-slate-300',
    textClass: 'text-slate-500',
    barColor: '#CBD5E1',
  },
};

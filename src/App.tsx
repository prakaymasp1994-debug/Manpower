import { useCallback, useEffect, useState } from 'react';
import { Menu, RefreshCw } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { DailyChecklistView } from './components/DailyChecklistView';
import { DashboardView } from './components/DashboardView';
import { EmployeesView } from './components/EmployeesView';
import { SheetSyncView } from './components/SheetSyncView';
import {
  MOCK_EMPLOYEES,
  buildInitialDailyRecordsForDate,
} from './data/mockEmployees';
import {
  AttendanceStatus,
  DailyRecordsByDate,
  Employee,
  NavTab,
  SheetConfig,
} from './types';
import { getTodayDateString } from './utils/exportCsv';

const STORAGE_KEYS = {
  employees: 'atc_manpower_employees_v1',
  config: 'atc_manpower_config_v1',
  secretSession: 'atc_manpower_secret_session_v1',
  dailyRecords: 'atc_manpower_daily_records_v1',
};

const TAB_META: Record<NavTab, { title: string; subtitle: string }> = {
  checklist: {
    title: 'เช็คลิสต์รายวัน',
    subtitle: 'ตรวจสอบและบันทึกสถานะการมาปฏิบัติงานของพนักงานรายวัน',
  },
  dashboard: {
    title: 'แดชบอร์ด',
    subtitle: 'ภาพรวมอัตรากำลังคนแยกตามส่วนงาน ช่องทางหลัก และสังกัด',
  },
  employees: {
    title: 'พนักงาน',
    subtitle: 'ฐานข้อมูลรายชื่อพนักงานทั้งหมดครบทุกคอลัมน์',
  },
  sync: {
    title: 'ตั้งค่า / เชื่อมต่อ Google Sheet',
    subtitle: 'จัดการ URL ของ Google Apps Script และซิงค์ข้อมูลล่าสุดจากชีต',
  },
};

function loadInitialConfig(): SheetConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.config);
    const sessionSecret = sessionStorage.getItem(STORAGE_KEYS.secretSession) ?? '';
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SheetConfig>;
      return {
        scriptUrl: typeof parsed.scriptUrl === 'string' ? parsed.scriptUrl : '',
        secretKey: sessionSecret,
        lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
        sourceMode: parsed.sourceMode === 'sheet' ? 'sheet' : 'mock',
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    scriptUrl: '',
    secretKey: '',
    lastSyncedAt: null,
    sourceMode: 'mock',
  };
}

function loadInitialEmployees(config: SheetConfig): Employee[] {
  if (config.sourceMode === 'sheet') {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.employees);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed as Employee[];
        }
      }
    } catch {
      // Fallback to mock data
    }
  }
  return MOCK_EMPLOYEES;
}

function loadInitialDailyRecords(today: string, employees: Employee[]): DailyRecordsByDate {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.dailyRecords);
    if (raw) {
      const parsed = JSON.parse(raw) as DailyRecordsByDate;
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seeded today records
  }
  return {
    [today]: buildInitialDailyRecordsForDate(employees, new Date().toISOString()),
  };
}

export default function App() {
  const [today] = useState(() => getTodayDateString());
  const [activeTab, setActiveTab] = useState<NavTab>('checklist');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [sheetConfig, setSheetConfig] = useState<SheetConfig>(() => loadInitialConfig());
  const [employees, setEmployees] = useState<Employee[]>(() =>
    loadInitialEmployees(loadInitialConfig())
  );
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [dailyRecords, setDailyRecords] = useState<DailyRecordsByDate>(() =>
    loadInitialDailyRecords(today, loadInitialEmployees(loadInitialConfig()))
  );

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncSuccessMessage, setSyncSuccessMessage] = useState<string | null>(null);

  // Persist non-sensitive config to localStorage and secretKey to sessionStorage only
  useEffect(() => {
    try {
      const safeConfig = {
        scriptUrl: sheetConfig.scriptUrl,
        lastSyncedAt: sheetConfig.lastSyncedAt,
        sourceMode: sheetConfig.sourceMode,
      };
      localStorage.setItem(STORAGE_KEYS.config, JSON.stringify(safeConfig));
      if (sheetConfig.secretKey) {
        sessionStorage.setItem(STORAGE_KEYS.secretSession, sheetConfig.secretKey);
      } else {
        sessionStorage.removeItem(STORAGE_KEYS.secretSession);
      }
    } catch {
      // Ignore quota errors
    }
  }, [sheetConfig]);

  useEffect(() => {
    if (sheetConfig.sourceMode === 'sheet') {
      try {
        localStorage.setItem(STORAGE_KEYS.employees, JSON.stringify(employees));
      } catch {
        // Ignore quota errors
      }
    }
  }, [employees, sheetConfig.sourceMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.dailyRecords, JSON.stringify(dailyRecords));
    } catch {
      // Ignore quota errors
    }
  }, [dailyRecords]);

  const recordsForDate = dailyRecords[selectedDate] ?? {};

  const handleUpdateStatus = useCallback(
    (employeeId: string, status: AttendanceStatus) => {
      const nowIso = new Date().toISOString();
      setDailyRecords((prev) => {
        const dayMap = prev[selectedDate] ?? {};
        const existing = dayMap[employeeId];
        return {
          ...prev,
          [selectedDate]: {
            ...dayMap,
            [employeeId]: {
              status,
              note: existing?.note ?? '',
              updatedAt: nowIso,
            },
          },
        };
      });
    },
    [selectedDate]
  );

  const handleUpdateNote = useCallback(
    (employeeId: string, note: string) => {
      const nowIso = new Date().toISOString();
      setDailyRecords((prev) => {
        const dayMap = prev[selectedDate] ?? {};
        const existing = dayMap[employeeId];
        return {
          ...prev,
          [selectedDate]: {
            ...dayMap,
            [employeeId]: {
              status: existing?.status ?? 'unchecked',
              note,
              updatedAt: nowIso,
            },
          },
        };
      });
    },
    [selectedDate]
  );

  const handleBulkSetStatus = useCallback(
    (employeeIds: string[], status: AttendanceStatus) => {
      const nowIso = new Date().toISOString();
      setDailyRecords((prev) => {
        const dayMap = { ...(prev[selectedDate] ?? {}) };
        employeeIds.forEach((empId) => {
          dayMap[empId] = {
            status,
            note: dayMap[empId]?.note ?? '',
            updatedAt: nowIso,
          };
        });
        return {
          ...prev,
          [selectedDate]: dayMap,
        };
      });
    },
    [selectedDate]
  );

  const handleResetDate = useCallback(() => {
    setDailyRecords((prev) => {
      const next = { ...prev };
      delete next[selectedDate];
      return next;
    });
  }, [selectedDate]);

  const performSync = useCallback(
    async (urlToUse: string, keyToUse: string) => {
      setSyncError(null);
      setSyncSuccessMessage(null);

      if (!urlToUse.trim()) {
        setSyncError('กรุณากรอก URL ของ Google Apps Script ก่อนกด Sync จากชีต');
        setActiveTab('sync');
        return;
      }

      setIsSyncing(true);
      try {
        const response = await fetch('/api/sync-sheet', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            scriptUrl: urlToUse.trim(),
            secretKey: keyToUse.trim(),
          }),
        });

        const payload = (await response.json()) as {
          employees?: Employee[];
          count?: number;
          syncedAt?: string;
          error?: string;
        };

        if (!response.ok || !Array.isArray(payload.employees)) {
          throw new Error(payload.error || 'ไม่สามารถดึงข้อมูลจาก Google Sheet ได้');
        }

        setEmployees(payload.employees);
        setSheetConfig({
          scriptUrl: urlToUse.trim(),
          secretKey: keyToUse.trim(),
          lastSyncedAt: payload.syncedAt ?? new Date().toISOString(),
          sourceMode: 'sheet',
        });
        setSyncSuccessMessage(
          `ดึงข้อมูลจาก Google Sheet สำเร็จ (${payload.employees.length} รายการ)`
        );
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'เกิดข้อผิดพลาดระหว่างการซิงค์ข้อมูล';
        setSyncError(msg);
      } finally {
        setIsSyncing(false);
      }
    },
    []
  );

  const handleSaveConfigOnly = useCallback((scriptUrl: string, secretKey: string) => {
    setSheetConfig((prev) => ({
      ...prev,
      scriptUrl,
      secretKey,
    }));
  }, []);

  const handleResetToMock = useCallback(() => {
    setEmployees(MOCK_EMPLOYEES);
    setSheetConfig((prev) => ({
      ...prev,
      sourceMode: 'mock',
      lastSyncedAt: null,
    }));
    setSyncError(null);
    setSyncSuccessMessage('สลับกลับมาใช้ข้อมูลตัวอย่าง (10 คน) เรียบร้อยแล้ว');
    try {
      localStorage.removeItem(STORAGE_KEYS.employees);
    } catch {
      // Ignore
    }
  }, []);

  const handleHeaderQuickSync = () => {
    if (sheetConfig.scriptUrl.trim()) {
      void performSync(sheetConfig.scriptUrl, sheetConfig.secretKey);
    } else {
      setActiveTab('sync');
    }
  };

  const currentTabMeta = TAB_META[activeTab];

  return (
    <div className="min-h-screen flex bg-[#F4F7F7] text-slate-900">
      {/* Left Navigation Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        employeeCount={employees.length}
        sheetConfig={sheetConfig}
        isSyncing={isSyncing}
        onQuickSync={handleHeaderQuickSync}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Right Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Contextual Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="เปิดเมนู"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="hidden sm:inline">ATC Manpower Control Tower</span>
                <span className="hidden sm:inline" aria-hidden="true">/</span>
                <span className="text-slate-600 font-medium truncate">
                  {currentTabMeta.title}
                </span>
              </div>
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 leading-tight truncate">
                {currentTabMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs text-slate-500 tabular-nums whitespace-nowrap">
              {sheetConfig.sourceMode === 'sheet'
                ? `Google Sheet · ${employees.length} คน`
                : `ข้อมูลตัวอย่าง · ${employees.length} คน`}
            </span>
            <button
              type="button"
              disabled={isSyncing}
              onClick={handleHeaderQuickSync}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F5257] hover:bg-[#0B3D3E] disabled:opacity-60 px-3.5 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'กำลัง Sync...' : 'Sync จากชีต'}</span>
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {syncError && activeTab !== 'sync' && (
            <div
              role="alert"
              className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <span>{syncError}</span>
              <button
                type="button"
                onClick={() => setActiveTab('sync')}
                className="text-xs font-semibold text-rose-900 underline shrink-0"
              >
                ตรวจสอบการตั้งค่า
              </button>
            </div>
          )}

          {activeTab === 'checklist' && (
            <DailyChecklistView
              employees={employees}
              selectedDate={selectedDate}
              onChangeDate={setSelectedDate}
              recordsForDate={recordsForDate}
              onUpdateStatus={handleUpdateStatus}
              onUpdateNote={handleUpdateNote}
              onBulkSetStatus={handleBulkSetStatus}
              onResetDate={handleResetDate}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              employees={employees}
              selectedDate={selectedDate}
              recordsForDate={recordsForDate}
            />
          )}

          {activeTab === 'employees' && (
            <EmployeesView
              employees={employees}
              selectedDate={selectedDate}
              recordsForDate={recordsForDate}
            />
          )}

          {activeTab === 'sync' && (
            <SheetSyncView
              sheetConfig={sheetConfig}
              employeeCount={employees.length}
              isSyncing={isSyncing}
              syncError={syncError}
              syncSuccessMessage={syncSuccessMessage}
              onSaveAndSync={performSync}
              onSaveConfigOnly={handleSaveConfigOnly}
              onResetToMock={handleResetToMock}
            />
          )}
        </main>
      </div>
    </div>
  );
}

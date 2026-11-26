import React from 'react';
import {
  ClipboardCheck,
  BarChart3,
  Users,
  RefreshCw,
  X,
  RadioTower,
} from 'lucide-react';
import { NavTab, SheetConfig } from '../types';
import { formatThaiDateTime } from '../utils/exportCsv';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  employeeCount: number;
  sheetConfig: SheetConfig;
  isSyncing: boolean;
  onQuickSync: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'checklist',
    label: 'เช็คลิสต์รายวัน',
    description: 'บันทึกสถานะกำลังคน',
    icon: ClipboardCheck,
  },
  {
    id: 'dashboard',
    label: 'แดชบอร์ด',
    description: 'กราฟสรุปส่วนงานและช่องทาง',
    icon: BarChart3,
  },
  {
    id: 'employees',
    label: 'พนักงาน',
    description: 'ฐานข้อมูลรายชื่อทั้งหมด',
    icon: Users,
  },
  {
    id: 'sync',
    label: 'Sync จากชีต',
    description: 'ตั้งค่า Google Sheet',
    icon: RefreshCw,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  employeeCount,
  sheetConfig,
  isSyncing,
  onQuickSync,
  mobileOpen,
  onCloseMobile,
}) => {
  const handleSelect = (tab: NavTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B3D3E] text-white select-none">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/12 text-teal-100">
            <RadioTower className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[15px] font-semibold leading-tight tracking-tight text-white truncate">
              ATC Manpower
            </div>
            <div className="text-xs text-teal-200/80 leading-tight mt-0.5 truncate">
              Control Tower
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="ปิดเมนู"
          className="lg:hidden rounded-lg p-1.5 text-teal-100 hover:bg-white/10 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="เมนูหลัก" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left transition-colors duration-150 ${
                isActive
                  ? 'bg-white text-[#0B3D3E] font-semibold shadow-sm'
                  : 'text-teal-50/85 hover:bg-white/10 hover:text-white font-medium'
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 ${
                  isActive ? 'text-[#0F5257]' : 'text-teal-200/80'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm leading-snug whitespace-nowrap truncate">
                  {item.label}
                </div>
                <div
                  className={`text-[11px] leading-tight mt-0.5 truncate ${
                    isActive ? 'text-[#0F5257]/75 font-normal' : 'text-teal-200/60 font-normal'
                  }`}
                >
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Data Source Footer */}
      <div className="px-4 py-4 border-t border-white/10 bg-[#083031]">
        <div className="text-xs text-teal-200/75">แหล่งข้อมูลปัจจุบัน</div>
        <div className="mt-1 flex items-baseline justify-between gap-2">
          <span className="text-sm font-medium text-white truncate">
            {sheetConfig.sourceMode === 'sheet' ? 'Google Sheet' : 'ข้อมูลตัวอย่าง'}
          </span>
          <span className="text-xs font-mono tabular-nums text-teal-200 shrink-0">
            {employeeCount} คน
          </span>
        </div>
        <div className="mt-1 text-[11px] text-teal-200/65 tabular-nums truncate">
          {sheetConfig.sourceMode === 'sheet'
            ? `ซิงค์ล่าสุด: ${formatThaiDateTime(sheetConfig.lastSyncedAt)}`
            : 'ยังไม่ได้เชื่อมต่อ URL ชีต'}
        </div>
        <button
          type="button"
          disabled={isSyncing}
          onClick={() => {
            if (sheetConfig.scriptUrl.trim()) {
              onQuickSync();
            } else {
              handleSelect('sync');
            }
          }}
          className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-white/12 hover:bg-white/18 disabled:opacity-60 px-3 py-2 text-xs font-medium text-white transition-colors whitespace-nowrap"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          <span>
            {isSyncing
              ? 'กำลังดึงข้อมูล...'
              : sheetConfig.scriptUrl.trim()
                ? 'Sync จากชีตตอนนี้'
                : 'ตั้งค่าเชื่อมต่อชีต'}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block lg:w-[260px] lg:shrink-0 lg:h-screen lg:sticky lg:top-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-[272px] max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};

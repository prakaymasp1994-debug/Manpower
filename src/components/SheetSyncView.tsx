import React, { useEffect, useState } from 'react';
import {
  RefreshCw,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Database,
  RotateCcw,
} from 'lucide-react';
import { SheetConfig } from '../types';
import { formatThaiDateTime } from '../utils/exportCsv';

interface SheetSyncViewProps {
  sheetConfig: SheetConfig;
  employeeCount: number;
  isSyncing: boolean;
  syncError: string | null;
  syncSuccessMessage: string | null;
  onSaveAndSync: (scriptUrl: string, secretKey: string) => Promise<void>;
  onSaveConfigOnly: (scriptUrl: string, secretKey: string) => void;
  onResetToMock: () => void;
}

const REQUIRED_COLUMNS = [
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

const SAMPLE_APPS_SCRIPT = `function doGet(e) {
  var SECRET_KEY = "YOUR_SECRET_KEY"; // ตั้ง Secret Key ให้ตรงกับในเว็บแอป
  if (SECRET_KEY && (!e || !e.parameter || e.parameter.key !== SECRET_KEY)) {
    return ContentService
      .createTextOutput(JSON.stringify({ error: "Invalid Secret Key" }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  var values = sheet.getDataRange().getDisplayValues();
  if (values.length < 2) {
    return ContentService
      .createTextOutput(JSON.stringify({ data: [] }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var headers = values[0];
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      obj[headers[j]] = values[i][j];
    }
    rows.push(obj);
  }

  return ContentService
    .createTextOutput(JSON.stringify({ data: rows }))
    .setMimeType(ContentService.MimeType.JSON);
}`;

export const SheetSyncView: React.FC<SheetSyncViewProps> = ({
  sheetConfig,
  employeeCount,
  isSyncing,
  syncError,
  syncSuccessMessage,
  onSaveAndSync,
  onSaveConfigOnly,
  onResetToMock,
}) => {
  const [scriptUrl, setScriptUrl] = useState(sheetConfig.scriptUrl);
  const [secretKey, setSecretKey] = useState(sheetConfig.secretKey);
  const [showKey, setShowKey] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setScriptUrl(sheetConfig.scriptUrl);
    setSecretKey(sheetConfig.secretKey);
  }, [sheetConfig.scriptUrl, sheetConfig.secretKey]);

  const handleSubmitSync = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveAndSync(scriptUrl.trim(), secretKey.trim());
  };

  const handleSaveOnly = () => {
    onSaveConfigOnly(scriptUrl.trim(), secretKey.trim());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(SAMPLE_APPS_SCRIPT);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left Column: Connection Settings Form */}
      <div className="xl:col-span-7 space-y-6">
        <section className="bg-white border border-slate-200/80 rounded-xl p-6">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                ตั้งค่า / เชื่อมต่อ Google Sheet
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                ระบุ URL ของ Google Apps Script Web App และ Secret Key เพื่อดึงข้อมูลพนักงานล่าสุดเข้าสู่ระบบ
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmitSync} className="mt-5 space-y-5">
            <div>
              <label
                htmlFor="gas-url"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                URL ของ Google Apps Script
              </label>
              <input
                id="gas-url"
                type="url"
                value={scriptUrl}
                onChange={(e) => setScriptUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0F5257] focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                รองรับเฉพาะ URL ที่ขึ้นต้นด้วย https://script.google.com/macros/s/
              </p>
            </div>

            <div>
              <label
                htmlFor="gas-secret"
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                Secret Key
              </label>
              <div className="relative">
                <input
                  id="gas-secret"
                  type={showKey ? 'text' : 'password'}
                  value={secretKey}
                  onChange={(e) => setSecretKey(e.target.value)}
                  placeholder="กรอก Secret Key (ถ้าตั้งค่าไว้ใน Apps Script)"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-3.5 pr-10 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0F5257] focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? 'ซ่อน Secret Key' : 'แสดง Secret Key'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                ระบบจะส่งค่าผ่านพารามิเตอร์ key ผ่านเซิร์ฟเวอร์ตัวกลางอย่างปลอดภัย
              </p>
            </div>

            {/* Feedback States */}
            {syncError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                <div>
                  <div className="font-medium">ไม่สามารถซิงค์ข้อมูลจาก Google Sheet ได้</div>
                  <div className="text-xs text-rose-700 mt-0.5">{syncError}</div>
                </div>
              </div>
            )}

            {syncSuccessMessage && !syncError && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-teal-700" />
                <div>
                  <div className="font-medium">{syncSuccessMessage}</div>
                  <div className="text-xs text-teal-800/80 mt-0.5 tabular-nums">
                    ซิงค์ล่าสุดเมื่อ {formatThaiDateTime(sheetConfig.lastSyncedAt)}
                  </div>
                </div>
              </div>
            )}

            {savedNotice && (
              <div className="text-xs text-teal-800 font-medium">
                บันทึกค่า URL และ Secret Key ลงในเบราว์เซอร์เรียบร้อยแล้ว
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={isSyncing}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F5257] hover:bg-[#0B3D3E] disabled:opacity-60 px-5 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap"
              >
                <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'กำลังดึงข้อมูลจากชีต...' : 'Sync จากชีต'}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveOnly}
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors whitespace-nowrap"
              >
                บันทึกการตั้งค่า
              </button>

              {sheetConfig.sourceMode === 'sheet' && (
                <button
                  type="button"
                  onClick={onResetToMock}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors whitespace-nowrap ml-auto"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>กลับไปใช้ข้อมูลตัวอย่าง (10 คน)</span>
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Current Data Status Summary */}
        <section className="bg-white border border-slate-200/80 rounded-xl p-6">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-900">
            <Database className="h-4 w-4 text-[#0F5257]" />
            <span>สถานะแหล่งข้อมูลปัจจุบัน</span>
          </div>
          <dl className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
            <div>
              <dt className="text-xs text-slate-500">โหมดข้อมูล</dt>
              <dd className="text-sm font-semibold text-slate-900 mt-1">
                {sheetConfig.sourceMode === 'sheet' ? 'เชื่อมต่อ Google Sheet' : 'ข้อมูลตัวอย่าง (Mock Data)'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">จำนวนพนักงานในระบบ</dt>
              <dd className="text-sm font-semibold text-[#0F5257] mt-1 tabular-nums">
                {employeeCount} คน
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">ซิงค์ข้อมูลล่าสุด</dt>
              <dd className="text-sm font-medium text-slate-700 mt-1 tabular-nums">
                {formatThaiDateTime(sheetConfig.lastSyncedAt)}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Right Column: Column Specification & Ready-to-Copy Apps Script */}
      <div className="xl:col-span-5 space-y-6">
        <section className="bg-white border border-slate-200/80 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900">
            โครงสร้างหัวคอลัมน์ใน Google Sheet
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            ตั้งชื่อหัวคอลัมน์แถวที่ 1 ใน Google Sheet ให้ตรงกับรายการด้านล่าง (รองรับทั้งภาษาไทยและภาษาอังกฤษ)
          </p>
          <ol className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-700">
            {REQUIRED_COLUMNS.map((col, idx) => (
              <li key={col} className="flex items-center gap-2 py-1 border-b border-slate-100">
                <span className="font-mono text-slate-400 tabular-nums w-4">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="font-medium text-slate-800">{col}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-white border border-slate-200/80 rounded-xl p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                ตัวอย่างโค้ด Google Apps Script (Code.gs)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                วางใน Extensions &rarr; Apps Script แล้วกด Deploy เป็น Web app (Anyone)
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyScript}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedCode ? (
                <>
                  <Check className="h-3.5 w-3.5 text-teal-700" />
                  <span>คัดลอกแล้ว</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>คัดลอกโค้ด</span>
                </>
              )}
            </button>
          </div>

          <pre className="mt-4 rounded-lg bg-[#082B2C] text-teal-50 p-4 text-[11px] leading-relaxed font-mono overflow-x-auto max-h-[300px]">
            <code>{SAMPLE_APPS_SCRIPT}</code>
          </pre>
        </section>
      </div>
    </div>
  );
};

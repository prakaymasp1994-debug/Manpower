import { DailyEntry, Employee } from '../types';

export const MOCK_EMPLOYEES: Employee[] = [
  {
    id: 'mock-ATC-00101',
    level: 'L5',
    position: 'หัวหน้าทีมดูแลลูกค้า (Team Lead)',
    employeeId: 'ATC-00101',
    name: 'นภัสสร วงศ์สุวรรณ',
    department: 'Customer Operations',
    section: 'Contact Center',
    channel: 'Inbound Voice',
    subChannel: 'Hotline 1234',
    affiliation: 'ATC สำนักงานใหญ่',
  },
  {
    id: 'mock-ATC-00102',
    level: 'L4',
    position: 'เจ้าหน้าที่บริการลูกค้าอาวุโส',
    employeeId: 'ATC-00102',
    name: 'ธนากร เจริญกิจ',
    department: 'Customer Operations',
    section: 'Contact Center',
    channel: 'Inbound Voice',
    subChannel: 'VIP Priority Line',
    affiliation: 'ATC สำนักงานใหญ่',
  },
  {
    id: 'mock-ATC-00103',
    level: 'L3',
    position: 'เจ้าหน้าที่บริการลูกค้า',
    employeeId: 'ATC-00103',
    name: 'พิมพ์ชนก รัตนไพศาล',
    department: 'Customer Operations',
    section: 'Contact Center',
    channel: 'Inbound Voice',
    subChannel: 'Hotline 1234',
    affiliation: 'ATC BKK Hub',
  },
  {
    id: 'mock-ATC-00104',
    level: 'L4',
    position: 'เจ้าหน้าที่ประสานงานช่องทางแชทอาวุโส',
    employeeId: 'ATC-00104',
    name: 'กิตติภพ ศิริวัฒน์',
    department: 'Digital Experience',
    section: 'Social & Chat',
    channel: 'Line OA',
    subChannel: 'ATC Official Line',
    affiliation: 'ATC สำนักงานใหญ่',
  },
  {
    id: 'mock-ATC-00105',
    level: 'L3',
    position: 'เจ้าหน้าที่ดูแลลูกค้าออนไลน์',
    employeeId: 'ATC-00105',
    name: 'ชลธิชา ปัญญาวงศ์',
    department: 'Digital Experience',
    section: 'Social & Chat',
    channel: 'Live Chat',
    subChannel: 'Web & App Chat',
    affiliation: 'ATC BKK Hub',
  },
  {
    id: 'mock-ATC-00106',
    level: 'L3',
    position: 'เจ้าหน้าที่ตอบกลับโซเชียลมีเดีย',
    employeeId: 'ATC-00106',
    name: 'ณัฐวุฒิ แสงทอง',
    department: 'Digital Experience',
    section: 'Social & Chat',
    channel: 'Social Media',
    subChannel: 'Facebook & Pantip',
    affiliation: 'Partner Outsource A',
  },
  {
    id: 'mock-ATC-00107',
    level: 'L5',
    position: 'ผู้เชี่ยวชาญบริหารเคสเร่งด่วน',
    employeeId: 'ATC-00107',
    name: 'ศิริกัญญา มณีโชติ',
    department: 'Service Assurance',
    section: 'Escalation & QA',
    channel: 'Email & Case',
    subChannel: 'Complaint Desk',
    affiliation: 'ATC สำนักงานใหญ่',
  },
  {
    id: 'mock-ATC-00108',
    level: 'L4',
    position: 'เจ้าหน้าที่ตรวจสอบคุณภาพบริการ (QA)',
    employeeId: 'ATC-00108',
    name: 'ปิยะวัฒน์ อุดมทรัพย์',
    department: 'Service Assurance',
    section: 'Escalation & QA',
    channel: 'Inbound Voice',
    subChannel: 'Call Audit & Coaching',
    affiliation: 'ATC สำนักงานใหญ่',
  },
  {
    id: 'mock-ATC-00109',
    level: 'L3',
    position: 'เจ้าหน้าที่สนับสนุนงานเอกสารและระบบ',
    employeeId: 'ATC-00109',
    name: 'อรอนงค์ สุขสวัสดิ์',
    department: 'Customer Operations',
    section: 'Back Office',
    channel: 'Email & Case',
    subChannel: 'Verification & Billing',
    affiliation: 'ATC เชียงใหม่',
  },
  {
    id: 'mock-ATC-00110',
    level: 'L3',
    position: 'เจ้าหน้าที่ติดตามสถานะคำร้อง',
    employeeId: 'ATC-00110',
    name: 'ภาณุพงศ์ เกียรติกุล',
    department: 'Customer Operations',
    section: 'Back Office',
    channel: 'Line OA',
    subChannel: 'Partner Support Line',
    affiliation: 'ATC เชียงใหม่',
  },
];

export function buildInitialDailyRecordsForDate(
  employees: Employee[],
  nowIso: string
): Record<string, DailyEntry> {
  const presetStatuses: Array<{ status: DailyEntry['status']; note: string }> = [
    { status: 'present', note: 'กะเช้า 08:30 - 17:30' },
    { status: 'present', note: 'กะเช้า 08:30 - 17:30' },
    { status: 'late', note: 'เข้างาน 09:05 (แจ้งล่วงหน้า)' },
    { status: 'wfh', note: 'สลับเวร WFH' },
    { status: 'present', note: 'กะเช้า 09:00 - 18:00' },
    { status: 'leave', note: 'ลาพักร้อน (อนุมัติแล้ว)' },
    { status: 'present', note: 'ดูแลเคสเร่งด่วน' },
    { status: 'present', note: 'ตรวจ QA รอบเช้า' },
    { status: 'off', note: 'วันหยุดประจำสัปดาห์' },
    { status: 'wfh', note: 'กะบ่าย 11:00 - 20:00' },
  ];

  const records: Record<string, DailyEntry> = {};
  employees.forEach((emp, idx) => {
    const preset = presetStatuses[idx];
    if (preset) {
      records[emp.employeeId] = {
        status: preset.status,
        note: preset.note,
        updatedAt: nowIso,
      };
    }
  });
  return records;
}

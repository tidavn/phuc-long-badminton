// Dinh nghia giai dau + logic thuan (khong phu thuoc database).
// Giai Noi Bo Phuc Long Badminton lan 2 nam 2026 — the thuc Cuoc Dua 80 Diem.

export type Position = 'A' | 'B1' | 'B2' | 'Nu';
export const POSITIONS: Position[] = ['A', 'B1', 'B2', 'Nu'];
export const POSITION_LABEL: Record<Position, string> = {
  A: 'A',
  B1: 'B1',
  B2: 'B2',
  Nu: 'Nữ',
};

export const TOURNAMENT = {
  name: 'Giải Nội Bộ Phúc Long Badminton lần 2 năm 2026',
  format: 'Cuộc Đua 80 Điểm',
  dateLabel: 'Thứ Bảy, 05/12/2026',
  startLabel: '8h30',
  // ISO co mui gio +07:00
  startISO: '2026-12-05T08:30:00+07:00',
  referee: 'Nam Kenny',
  teams: 5,
  playersPerTeam: 4,
  totalPlayers: 20,
  branches: 2,
  pairings: 8,
  matchesPerPairing: 4,
  totalMatches: 32,
  courts: 2,
  matchRefMinutes: 15,
  breakMinutes: 5,
  breakBeforeDeciderMinutes: 10,
  expectedFinish: '~16:25',
};

export const CLUB = {
  name: 'Phúc Long Badminton',
  since: 'Since 2025',
  system: 'Hệ thống sân cầu Phúc Long Badminton',
  youtube: 'https://www.youtube.com/@Phuclong.badminton',
  branches: [
    '35/76 An Dương, Tây Hồ, Hà Nội',
    '39/76 An Dương, Tây Hồ, Hà Nội',
    '27 Lê Văn Lương, Thanh Xuân, Hà Nội',
    '6 Lê Văn Thiêm, Thanh Xuân, Hà Nội',
    '460 Trần Quý Cáp, Đống Đa, Hà Nội',
  ],
};

// 20 VDV goc (seed). Nu giu doi 1..5 tu dau (doi truong); nam chua xep doi.
export const SEED_PLAYERS: { name: string; position: Position; teamId: number | null }[] = [
  { name: 'Khánh Toàn', position: 'A', teamId: null },
  { name: 'Hòa Giang', position: 'A', teamId: null },
  { name: 'Đức Chính', position: 'A', teamId: null },
  { name: 'Minh Anh', position: 'A', teamId: null },
  { name: 'Quang Khánh', position: 'A', teamId: null },
  { name: 'Hoài Sơn', position: 'B1', teamId: null },
  { name: 'Hoàng Anh', position: 'B1', teamId: null },
  { name: 'Minh Tâm', position: 'B1', teamId: null },
  { name: 'Tuấn Nam', position: 'B1', teamId: null },
  { name: 'Đạt Nguyễn', position: 'B1', teamId: null },
  { name: 'Phi Anh', position: 'B2', teamId: null },
  { name: 'Xuân Phúc', position: 'B2', teamId: null },
  { name: 'Hoàng Long', position: 'B2', teamId: null },
  { name: 'Thanh Tùng', position: 'B2', teamId: null },
  { name: 'Tô Năng', position: 'B2', teamId: null },
  { name: 'Phương Mai', position: 'Nu', teamId: 1 },
  { name: 'Khánh Ly', position: 'Nu', teamId: 2 },
  { name: 'Thu Huyền', position: 'Nu', teamId: 3 },
  { name: 'Ngọc Trâm', position: 'Nu', teamId: 4 },
  { name: 'Thanh Huyền', position: 'Nu', teamId: 5 },
];

// --- Cap dau ---
// Nhanh 1: 3 doi vong tron (3 cap). Nhanh 2: 2 doi (1 cap).
// Play-off: hang 3 nhanh 1 vs hang 2 nhanh 2, thang lay suat ban ket thu 4.
// BK-01: nhat nhanh 1 vs thang PO-01. BK-02: nhi nhanh 1 vs nhat nhanh 2.
// CK-01: thang BK-01 vs thang BK-02.
export type PairingStage = 'branch' | 'playoff' | 'semi' | 'final';
export interface PairingDef {
  id: string;
  stage: PairingStage;
  branch: 'N1' | 'N2' | null;
  label: string;
  slotA: string;
  slotB: string;
}
export const PAIRING_DEFS: PairingDef[] = [
  { id: 'N1-01', stage: 'branch', branch: 'N1', label: 'Nhánh 1 · Cặp 1', slotA: 'N1T1', slotB: 'N1T2' },
  { id: 'N1-02', stage: 'branch', branch: 'N1', label: 'Nhánh 1 · Cặp 2', slotA: 'N1T1', slotB: 'N1T3' },
  { id: 'N1-03', stage: 'branch', branch: 'N1', label: 'Nhánh 1 · Cặp 3', slotA: 'N1T2', slotB: 'N1T3' },
  { id: 'N2-01', stage: 'branch', branch: 'N2', label: 'Nhánh 2 · Cặp 1', slotA: 'N2T1', slotB: 'N2T2' },
  { id: 'PO-01', stage: 'playoff', branch: null, label: 'Play-off', slotA: 'N1#3', slotB: 'N2#2' },
  { id: 'BK-01', stage: 'semi', branch: null, label: 'Bán kết 1', slotA: 'N1#1', slotB: 'PO-01W' },
  { id: 'BK-02', stage: 'semi', branch: null, label: 'Bán kết 2', slotA: 'N1#2', slotB: 'N2#1' },
  { id: 'CK-01', stage: 'final', branch: null, label: 'Chung kết', slotA: 'BK-01W', slotB: 'BK-02W' },
];
export const PAIRING_ORDER = PAIRING_DEFS.map((d) => d.id);
export const STAGE_LABEL: Record<PairingStage, string> = {
  branch: 'Vòng nhánh',
  playoff: 'Play-off',
  semi: 'Bán kết',
  final: 'Chung kết',
};

// Tran trong cap: 1: B1-B2, 2: A-Nu, 3: B1-Nu, 4: A-B2 (Dua 80).
export interface MatchDef {
  no: number;
  posA: Position;
  posB: Position;
  label: string;
  decider: boolean;
}
export const MATCH_DEFS: MatchDef[] = [
  { no: 1, posA: 'B1', posB: 'B2', label: 'Trận 1 · B1 – B2', decider: false },
  { no: 2, posA: 'A', posB: 'Nu', label: 'Trận 2 · A – Nữ', decider: false },
  { no: 3, posA: 'B1', posB: 'Nu', label: 'Trận 3 · B1 – Nữ', decider: false },
  { no: 4, posA: 'A', posB: 'B2', label: 'Trận 4 · A – B2 (Đua 80)', decider: true },
];

// --- Luat tinh diem ---
// Tran 1-3: cham 21 la thang, khong can cach 2.
// Tran 4 (Dua 80): diem hien thi = diem goc (tong 3 tran dau) + diem danh them;
// thang khi cham 80. Rieng cap chung ket (CK-01): tran 4 thang khi >= 80 va
// hon doi thu >= 2; neu 80-80 thi danh tiep cach 2, doi nao cham 100 tong
// diem truoc thi thang (tran 100).
export function isFinalPairing(pairingId: string): boolean {
  return PAIRING_DEFS.find((d) => d.id === pairingId)?.stage === 'final';
}

export function isMatchWon(matchNo: number, totalA: number, totalB: number, isFinal = false): 'a' | 'b' | null {
  if (matchNo === 4) {
    if (isFinal) {
      if (totalA >= 100) return 'a';
      if (totalB >= 100) return 'b';
      if (totalA >= 80 && totalA - totalB >= 2) return 'a';
      if (totalB >= 80 && totalB - totalA >= 2) return 'b';
      return null;
    }
    if (totalA >= 80) return 'a';
    if (totalB >= 80) return 'b';
    return null;
  }
  if (totalA >= 21) return 'a';
  if (totalB >= 21) return 'b';
  return null;
}

export function fmtClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function fmtTimeVN(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });
}

export function fmtDateTimeVN(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

// --- Kieu du lieu tra ve cho client ---
export interface Player {
  id: number;
  name: string;
  position: Position;
  is_official: boolean;
  team_id: number | null;
}
export interface Team {
  id: number;
  name: string;
  branch: 'N1' | 'N2' | null;
  members: Player[];
}
export interface MatchState {
  id: string;
  pairing_id: string;
  match_no: number;
  court: number;
  // Diem hien thi (tran 4 da cong diem goc).
  score_a: number | null;
  score_b: number | null;
  // Diem danh them o tran 4 (hien thi = goc + them); tran 1-3 bang diem hien thi.
  own_a: number | null;
  own_b: number | null;
  carried_a: number;
  carried_b: number;
  status: 'scheduled' | 'live' | 'finished';
  started_at: string | null;
  ended_at: string | null;
  duration_seconds: number | null;
  projected_start: string | null;
  projected_end: string | null;
  player_a: string | null;
  player_b: string | null;
}
export interface PairingState {
  id: string;
  stage: PairingStage;
  branch: 'N1' | 'N2' | null;
  label: string;
  team_a_id: number | null;
  team_b_id: number | null;
  team_a_name: string | null;
  team_b_name: string | null;
  winner_team_id: number | null;
  matches: MatchState[];
}
export interface DrawEvent {
  id: number;
  round: Position;
  turn: number;
  team_id: number;
  player_id: number;
  player_name: string;
  woman_name: string;
  created_at: string;
}
export interface StandingRow {
  team_id: number;
  team_name: string;
  branch: 'N1' | 'N2';
  played: number;
  won: number;
  lost: number;
  points_for: number;
  points_against: number;
  diff: number;
}
export interface DrawStatus {
  round: Position | null;
  turn: number;
  done: boolean;
  blocked_reason: string | null;
  counts: Record<Position, number>;
}
export interface FullState {
  meta: { referee: string; start_iso: string; date_label: string };
  players: Player[];
  teams: Team[];
  pairings: PairingState[];
  draw_events: DrawEvent[];
  standings: StandingRow[];
  draw_status: DrawStatus;
  db_mode: 'postgres' | 'memory';
}

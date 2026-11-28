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
  expectedFinish: '~17:20',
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
  { id: 'N1-01', stage: 'branch', branch: 'N1', label: 'Nhánh 1 · Lượt 1', slotA: 'N1T1', slotB: 'N1T2' },
  { id: 'N1-02', stage: 'branch', branch: 'N1', label: 'Nhánh 1 · Lượt 2', slotA: 'N1T1', slotB: 'N1T3' },
  { id: 'N1-03', stage: 'branch', branch: 'N1', label: 'Nhánh 1 · Lượt 3', slotA: 'N1T2', slotB: 'N1T3' },
  { id: 'N2-01', stage: 'branch', branch: 'N2', label: 'Nhánh 2 · Lượt 1', slotA: 'N2T1', slotB: 'N2T2' },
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

// Tran trong cap: cap doi ghep theo vi tri — ca 2 ben deu dung cung cap.
// 1: (B1+B2), 2: (A+Nu), 3: (B1+Nu), 4: (A+B2) (Dua 80).
export interface MatchDef {
  no: number;
  pair: [Position, Position];
  label: string;
  decider: boolean;
}
export const MATCH_DEFS: MatchDef[] = [
  { no: 1, pair: ['B1', 'B2'], label: 'Trận 1 · B1 + B2', decider: false },
  { no: 2, pair: ['A', 'Nu'], label: 'Trận 2 · A + Nữ', decider: false },
  { no: 3, pair: ['B1', 'Nu'], label: 'Trận 3 · B1 + Nữ', decider: false },
  { no: 4, pair: ['A', 'B2'], label: 'Trận 4 · A + B2 (Đua 80)', decider: true },
];

// --- Luat tinh diem ---
// Moi tran (ke ca tran 4) danh nhu vong loai: cham 21 diem RIENG cua tran
// do la thang tran, khong can cach 2. Tran 4 khong ket thuc o 80 tong.
// Neu ca 2 ben deu >= 21 (chi xay ra khi nhap tay sai, vi bam +1 dung
// ngay khi 1 ben cham 21) thi ben co diem cao hon thang; bang nhau thi
// chua phan thang.
export function isMatchWon(matchNo: number, scoreA: number, scoreB: number): 'a' | 'b' | null {
  if (scoreA >= 21 && scoreB >= 21) return scoreA > scoreB ? 'a' : scoreB > scoreA ? 'b' : null;
  if (scoreA >= 21) return 'a';
  if (scoreB >= 21) return 'b';
  return null;
}

// Doi thang cap theo tong diem khi co doi cham 80: doi co tong cao hon
// thang; neu ca 2 deu >= 80 ma bang tong thi tra null (can lich su diem
// de biet ai cham 80 truoc — truong hop nay duoc giu lai tu lan ghi truoc).
export function tieWinnerByTotal(totalA: number, totalB: number): 'a' | 'b' | null {
  if (totalA >= 80 && totalA > totalB) return 'a';
  if (totalB >= 80 && totalB > totalA) return 'b';
  return null;
}

// Doi thang cap khi tran 4 ket thuc ma chua doi nao cham 80 tong: doi co
// tong cao hon thang; bang tong thi doi thang tran 4 (cham 21 rieng) thang.
export function tieWinnerByHigherTotal(totalA: number, totalB: number, matchWinner: 'a' | 'b' | null): 'a' | 'b' | null {
  if (totalA > totalB) return 'a';
  if (totalB > totalA) return 'b';
  return matchWinner;
}

// --- Giai thuong / vinh danh ---
// Doi thua trong 1 cap = doi con lai (khong phai doi thang). Chi tinh khi
// cap da co doi thang.
export interface PrizeWinner {
  teamId: number;
  teamName: string;
}
export interface Prizes {
  champion: PrizeWinner | null; // Vo dich — thang CK-01
  runnerUp: PrizeWinner | null; // Nhi — thua CK-01
  // Ba — 2 doi thua BK-01/BK-02, giu rieng tung ban ket (khong dung mang
  // loc: neu chi 1 ban ket xong thi doi thua ban ket do se bi gan nham
  // sang nhan "ban ket 1").
  third: { bk1: PrizeWinner | null; bk2: PrizeWinner | null };
  fifth: PrizeWinner | null; // Khuyen khich — thua PO-01
  anyDecided: boolean; // Da co it nhat 1 giai duoc xac dinh
  allDecided: boolean; // Giai da ket thuc (da co vo dich)
}
function isDecided(p: PairingState | undefined): p is PairingState {
  // Chi tinh giai khi cap that su da danh xong: tran 4 ket thuc VA co doi
  // thang. Rieng dieu kien tran 4 la quan trong — trong tai co the chot
  // tay doi thang (setPairingWinner) cho cap chua danh; neu chi dua vao
  // winner_team_id thi muc Vinh danh se hien giai cho cap chua danh xong
  // (ke ca "Giai dau da ket thuc" khi chung ket chua danh).
  if (!p || p.winner_team_id == null) return false;
  return p.matches.find((m) => m.match_no === 4)?.status === 'finished';
}
function loserOf(p: PairingState | undefined): PrizeWinner | null {
  if (!isDecided(p)) return null;
  if (p.winner_team_id === p.team_a_id) {
    return p.team_b_id != null ? { teamId: p.team_b_id, teamName: p.team_b_name ?? `Đội ${p.team_b_id}` } : null;
  }
  if (p.winner_team_id === p.team_b_id) {
    return p.team_a_id != null ? { teamId: p.team_a_id, teamName: p.team_a_name ?? `Đội ${p.team_a_id}` } : null;
  }
  return null;
}
function winnerOf(p: PairingState | undefined): PrizeWinner | null {
  if (!isDecided(p)) return null;
  if (p.winner_team_id === p.team_a_id) return { teamId: p.team_a_id!, teamName: p.team_a_name ?? `Đội ${p.team_a_id}` };
  if (p.winner_team_id === p.team_b_id) return { teamId: p.team_b_id!, teamName: p.team_b_name ?? `Đội ${p.team_b_id}` };
  return null;
}
export function computePrizes(state: FullState): Prizes {
  const byId = new Map(state.pairings.map((p) => [p.id, p]));
  const ck = byId.get('CK-01');
  const bk1 = byId.get('BK-01');
  const bk2 = byId.get('BK-02');
  const po = byId.get('PO-01');
  const champion = winnerOf(ck);
  const runnerUp = loserOf(ck);
  const third = { bk1: loserOf(bk1), bk2: loserOf(bk2) };
  const fifth = loserOf(po);
  const anyDecided = champion != null || runnerUp != null || third.bk1 != null || third.bk2 != null || fifth != null;
  return { champion, runnerUp, third, fifth, anyDecided, allDecided: champion != null };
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

// --- Lich thi dau dan xen (slot) ---
// Moi tran la 1 cap doi (2 VDV moi ben, ghep theo vi tri). Lich xep theo
// luot (slot), 2 san song song, uu tien de VDV duoc nghi that:
// - Vong nhanh + ban ket (nhieu cap): VDV nghi it nhat 25 phut giua 2 tran.
// - Play-off + chung ket (chi 1 cap, khong dan xen duoc): nghi 15 phut.
// - Nghi 10 phut truoc slot co tran 4 (Dua 80).
// - Nghi 15 phut truoc play-off va chung ket; 5 phut truoc ban ket
//   (ban ket 2 danh truoc de doi thang play-off duoc nghi).
// Thu tu cap trong giai doan ban ket la BK-02 roi BK-01.
export interface SchedInput {
  id: string;
  pairingId: string;
  matchNo: number;
  durationMs: number;
  startedAtMs: number | null;
  endedAtMs: number | null;
}
export interface SchedOutput {
  start: string;
  end: string;
  court: number;
}
const SCHEDULE_STAGES: { ties: string[]; minRestMin: number; firstGapMin: number }[] = [
  { ties: ['N1-01', 'N1-02', 'N1-03', 'N2-01'], minRestMin: 25, firstGapMin: 0 },
  { ties: ['PO-01'], minRestMin: 15, firstGapMin: 15 },
  { ties: ['BK-02', 'BK-01'], minRestMin: 25, firstGapMin: 5 },
  { ties: ['CK-01'], minRestMin: 15, firstGapMin: 15 },
];
const GAP_CANDIDATES_MIN = [5, 10, 15, 25, 35];

function waveOf(matchNo: number): number {
  return matchNo <= 2 ? 0 : matchNo === 3 ? 1 : 2;
}

// Khoa dinh danh VDV (ao) cho 1 tran: theo slot doi + vi tri trong cap.
// Moi slot (N1T1, N1#3, PO-01W, ...) la 1 doi rieng biet.
function matchPlayerKeys(pairingId: string, matchNo: number): Set<string> {
  const def = PAIRING_DEFS.find((d) => d.id === pairingId);
  const md = MATCH_DEFS.find((x) => x.no === matchNo);
  const keys = new Set<string>();
  if (!def || !md) return keys;
  for (const slot of [def.slotA, def.slotB]) {
    for (const pos of md.pair) keys.add(`${slot}:${pos}`);
  }
  return keys;
}

export function computeSlotSchedule(inputs: SchedInput[], nowMs: number = Date.now()): Map<string, SchedOutput> {
  const out = new Map<string, SchedOutput>();
  // Chi nhan gio that trong ngay thi dau (05/12/2026): gio bat dau/ket thuc
  // con sot tu luc thu truoc ngay thi dau khong duoc keo lich lech ngay.
  const dayStartMs = new Date(`${TOURNAMENT.startISO.slice(0, 10)}T00:00:00+07:00`).getTime();
  const dayEndMs = dayStartMs + 24 * 60 * 60 * 1000;
  const inDay = (t: number | null): number | null => (t != null && t >= dayStartMs && t < dayEndMs ? t : null);
  const norm = inputs.map((m) => ({ ...m, startedAtMs: inDay(m.startedAtMs), endedAtMs: inDay(m.endedAtMs) }));
  const byId = new Map(norm.map((m) => [m.id, m]));
  const placedSlot = new Map<string, number>(); // match id -> slot index
  const lastEnd = new Map<string, number>(); // player key -> end ms
  let cursor = new Date(TOURNAMENT.startISO).getTime();
  let slotIndex = 0;

  for (const stage of SCHEDULE_STAGES) {
    const stageMatches = norm
      .filter((m) => stage.ties.includes(m.pairingId))
      .sort(
        (a, b) =>
          waveOf(a.matchNo) - waveOf(b.matchNo) ||
          stage.ties.indexOf(a.pairingId) - stage.ties.indexOf(b.pairingId) ||
          a.matchNo - b.matchNo,
      );
    if (stageMatches.length === 0) continue;
    const remaining = [...stageMatches];
    let firstInStage = true;
    while (remaining.length > 0) {
      const minGap = firstInStage ? stage.firstGapMin : 5;
      const gaps = [...new Set([minGap, ...GAP_CANDIDATES_MIN.filter((g) => g >= minGap)])].sort((a, b) => a - b);
      let chosen: { picked: SchedInput[]; start: number } | null = null;
      for (const gapMin of gaps) {
        const start = cursor + gapMin * 60 * 1000;
        const picked: SchedInput[] = [];
        const pickedKeys = new Set<string>();
        for (const m of remaining) {
          if (picked.length >= 2) break;
          if (m.matchNo === 3) {
            const d1 = byId.get(`${m.pairingId}-M1`);
            const d2 = byId.get(`${m.pairingId}-M2`);
            if (!d1 || !d2 || !placedSlot.has(d1.id) || !placedSlot.has(d2.id)) continue;
            if (placedSlot.get(d1.id)! >= slotIndex || placedSlot.get(d2.id)! >= slotIndex) continue;
          }
          if (m.matchNo === 4) {
            const d3 = byId.get(`${m.pairingId}-M3`);
            if (!d3 || !placedSlot.has(d3.id) || placedSlot.get(d3.id)! >= slotIndex) continue;
          }
          const keys = matchPlayerKeys(m.pairingId, m.matchNo);
          // Tran 4 (Dua) chi chung slot voi tran 4 khac: 2 tran quyet dinh
          // cua 2 ban ket danh song song, khong ghep voi tran 3.
          if (picked.length > 0 && (picked[0].matchNo === 4 || m.matchNo === 4) && !(picked[0].matchNo === 4 && m.matchNo === 4)) {
            continue;
          }
          let ok = true;
          for (const k of keys) {
            const le = lastEnd.get(k);
            if (le !== undefined && start - le < stage.minRestMin * 60 * 1000) {
              ok = false;
              break;
            }
            if (pickedKeys.has(k)) {
              ok = false;
              break;
            }
          }
          if (!ok) continue;
          picked.push(m);
          for (const k of keys) pickedKeys.add(k);
        }
        if (picked.length === 0) continue;
        if (picked.some((m) => m.matchNo === 4) && gapMin < 10) continue; // Nghi 10' truoc tran Dua.
        chosen = { picked, start };
        break;
      }
      if (!chosen) {
        // Khong xep duoc du khoang nghi lon nhat: dat tran uu tien cao nhat
        // ma du phu thuoc (ly thuyet khong xay ra vi nghi 35' luon du).
        const m =
          remaining.find((x) => {
            if (x.matchNo === 3) return placedSlot.has(`${x.pairingId}-M1`) && placedSlot.has(`${x.pairingId}-M2`);
            if (x.matchNo === 4) return placedSlot.has(`${x.pairingId}-M3`);
            return true;
          }) ?? remaining[0];
        chosen = { picked: [m], start: cursor + 35 * 60 * 1000 };
      }
      // Gio that: tran dau tien bat dau la moc chuan cua ca ngay — gio that
      // (som hay muon) thay gio du kien, tran nhanh thi keo lich som lai,
      // tran cham thi day lich lui. Moi tran ghi gio bat dau/ket thuc that
      // cua rieng no (nghi tinh tu luc tran cua minh ket thuc); luot chi
      // doi khi tran muon nhat trong luot ket thuc.
      const realStarts = chosen.picked.map((m) => m.startedAtMs).filter((x): x is number => x != null);
      const slotStart = realStarts.length > 0 ? Math.min(...realStarts) : chosen.start;
      let slotEnd = slotStart;
      chosen.picked.forEach((m, idx) => {
        const start = m.startedAtMs ?? slotStart;
        let end = m.endedAtMs ?? start + m.durationMs;
        // Tran dang danh ma da qua 15' tham chieu: gio ket thuc du kien
        // khong duoc nam trong qua khu — day toi "bay gio" de cac tran
        // sau doi theo gio that, khong hien gio du kien da qua.
        if (m.startedAtMs != null && m.endedAtMs == null) {
          end = Math.max(end, nowMs);
        }
        out.set(m.id, { start: new Date(start).toISOString(), end: new Date(end).toISOString(), court: idx + 1 });
        placedSlot.set(m.id, slotIndex);
        for (const k of matchPlayerKeys(m.pairingId, m.matchNo)) lastEnd.set(k, end);
        slotEnd = Math.max(slotEnd, end);
      });
      for (const m of chosen.picked) {
        const i = remaining.indexOf(m);
        if (i >= 0) remaining.splice(i, 1);
      }
      cursor = Math.max(cursor, slotEnd); // Khong de lich chay nguoc neu tran danh lech luot.
      slotIndex += 1;
      firstInStage = false;
    }
    // Truyen gio ket thuc sang slot "doi thang" (PO-01W, BK-01W, ...): doi
    // thang 1 cap se mang khoa slot thang o vong sau, nhung luc danh cap
    // truoc no mang khoa slot doi (N1#3, N2#2, ...) — hai khoa khac nhau
    // nen buoc kiem tra nghi khong nhan ra la cung nguoi. Truyen gio ket
    // thuc muon nhat cua cap truoc sang khoa thang de vong sau nghi du
    // (vi du doi thang PO-01 duoc nghi 25' truoc BK-01 ke ca khi BK-02
    // danh nhanh). Truoc day chi dua vao thu tu slot nen BK-02 danh nhanh
    // thi doi thang PO chi nghi 20'.
    for (const tieId of stage.ties) {
      const ends: number[] = [];
      for (const m of norm.filter((x) => x.pairingId === tieId)) {
        const o = out.get(m.id);
        if (o) ends.push(new Date(o.end).getTime());
      }
      if (ends.length === 0) continue;
      const latest = Math.max(...ends);
      for (const pos of ['A', 'B1', 'B2', 'Nu']) {
        lastEnd.set(`${tieId}W:${pos}`, latest);
      }
    }
  }
  return out;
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
  // Diem hien thi (tran 4 = tong diem: goc + rieng tran 4).
  score_a: number | null;
  score_b: number | null;
  // Diem rieng cua tran (tran 4: diem danh trong tran 4, cham 21 la thang
  // tran; tran 1-3 bang diem hien thi).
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
  // Cap doi moi ben ("Ten + Ten"), null khi doi chua xep du.
  pair_a: string | null;
  pair_b: string | null;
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

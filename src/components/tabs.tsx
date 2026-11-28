// Cac tab cua web giai dau.
'use client';

import { useEffect, useRef, useState } from 'react';
import {
  CLUB,
  TOURNAMENT,
  MATCH_DEFS,
  POSITION_LABEL,
  POSITIONS,
  buildFlatSchedule,
  computePrizes,
  fmtClock,
  fmtTimeVN,
  matchContentLabel,
  type FullState,
  type MatchState,
  type PairingState,
  type Player,
  type Position,
  type PrizeWinner,
} from '@/lib/tournament';
import { LOGO_DATA_URI } from '@/lib/logo';
import Fireworks from '@/components/Fireworks';

export interface TabProps {
  state: FullState;
  now: number;
  busy: boolean;
  act: (action: string, params?: Record<string, unknown>) => Promise<FullState | null>;
  confirm: (title: string, text: string, onYes: () => void) => void;
  notify: (msg: string, isError?: boolean) => void;
  onDrawn?: (teamId: number, playerName: string) => void;
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-violet-100 bg-white p-4 shadow-sm ${className}`}>{children}</div>;
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 text-lg font-extrabold text-[#2e1065]">{children}</h2>;
}

function StatusBadge({ status }: { status: MatchState['status'] }) {
  if (status === 'finished') return <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">Đã đấu xong</span>;
  if (status === 'live') return <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">Đang đấu</span>;
  return <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500">Chưa đấu</span>;
}

function ScoreLine({ m }: { m: MatchState }) {
  if (m.score_a == null || m.score_b == null) return <span className="text-slate-400">–</span>;
  // Chi hien diem RIENG cua tran (tran 4: diem tran 4, cham 21 thang tran).
  // Tong diem hien rieng o duoi (MatchScorer) / dang pill (Lich thi dau)
  // de khong chen chuc, de doc.
  if (m.match_no === 4) {
    return (
      <span className="font-extrabold text-[#2e1065]">
        {m.own_a ?? 0} – {m.own_b ?? 0}
      </span>
    );
  }
  return (
    <span className="font-extrabold text-[#2e1065]">
      {m.score_a} – {m.score_b}
    </span>
  );
}

// Cap da danh xong = tran 4 da ket thuc. Dung cho nhan "Da dau xong" va
// banner vo dich: chi dua vao winner_team_id thi sai khi trong tai chot
// tay doi thang cho cap chua danh, hoac khi tran 4 dang duoc mo lai sua.
function isTieFinished(p: PairingState): boolean {
  return p.matches.find((m) => m.match_no === 4)?.status === 'finished';
}

// BANG THANG CAP — hien to, ro o dau the cap trong tab Nhap diem ngay
// khi tran 4 ket thuc: doi thang (to, vang), doi thua, diem tung tran,
// tong diem va ly do thang (cham 80 truoc hay tong cao hon). De trong tai
// va nguoi xem nhin la hieu ngay, khong phai doc dong chu nho.
function TieWinnerBanner({ p }: { p: PairingState }) {
  const m4 = p.matches.find((m) => m.match_no === 4);
  if (!m4 || m4.status !== 'finished' || m4.score_a == null || m4.score_b == null) return null;
  if (!p.winner_team_id) return null;
  // Doi thang phai la 1 trong 2 doi cua cap — neu khong khop (doi thang
  // mo coi do cap truoc bi sua diem sau khi cap nay da co doi thang),
  // an banner thay vi ghi sai ten doi.
  if (p.winner_team_id !== p.team_a_id && p.winner_team_id !== p.team_b_id) return null;
  const winnerName = p.winner_team_id === p.team_a_id ? p.team_a_name : p.team_b_name;
  const loserName = p.winner_team_id === p.team_a_id ? p.team_b_name : p.team_a_name;
  const totalA = m4.score_a;
  const totalB = m4.score_b;
  // Ly do thang phai tinh theo tong cua DOI THANG, khong phai "co ben nao
  // cham 80": neu doi thang do chot tay ma tong thap hon (vd. 79-81) thi
  // ghi "cham 80 truoc" la sai — doi thang chua tung cham 80.
  const winnerTotal = p.winner_team_id === p.team_a_id ? totalA : totalB;
  const loserTotal = p.winner_team_id === p.team_a_id ? totalB : totalA;
  const reason =
    winnerTotal >= 80
      ? 'Chạm 80 tổng trước'
      : winnerTotal > loserTotal
        ? 'Thắng nhờ tổng cao hơn'
        : 'Do trọng tài quyết định';
  const scoreLine = p.matches
    .map((m) => {
      if (m.score_a == null || m.score_b == null) return '–';
      return m.match_no === 4 ? `${m.own_a ?? 0}–${m.own_b ?? 0}` : `${m.score_a}–${m.score_b}`;
    })
    .join(' · ');
  return (
    <div className="mt-3 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-50 p-4 text-center shadow-sm">
      <p className="text-xs font-black uppercase tracking-widest text-amber-700">🏆 Đội thắng lượt</p>
      <p className="mt-1 text-2xl font-black leading-tight text-amber-800">{winnerName ?? `Đội ${p.winner_team_id}`}</p>
      <p className="text-sm font-bold text-slate-600">thắng {loserName ?? '—'}</p>
      <p className="mt-2 text-sm font-bold text-[#2e1065]">Điểm các trận: {scoreLine}</p>
      <p className="text-sm text-slate-700">
        Tổng điểm {totalA}–{totalB} · {reason}
      </p>
    </div>
  );
}

// The 1 doi duoc vinh danh (ten + 4 thanh vien, chi ten — khong tien to
// vi tri A/B1/B2/Nu) trong muc Vinh danh.
function HonoredTeam({ w, state }: { w: PrizeWinner; state: FullState }) {
  const team = state.teams.find((t) => t.id === w.teamId);
  const names = team ? POSITIONS.map((pos) => team.members.find((x) => x.position === pos)?.name).filter((n): n is string => !!n) : [];
  return (
    <div>
      <p className="text-lg font-black leading-tight text-[#2e1065]">{w.teamName}</p>
      {names.length > 0 && <p className="mt-1 text-sm font-semibold text-slate-600">{names.join(' · ')}</p>}
    </div>
  );
}

// Muc VINH DANH — CHI hien khi giai ket thuc han (CK-01 co doi thang),
// o tren dau tien cua Tong quan va Xep hang. Kicker "PHUC LONG
// BADMINTON" + dong ten giai, san khau tim dam, cup vang co logo o giua
// + logo goc phai, bui Nhat/Nhi/dong Ba/Khuyen khich, phao hoa tu ban +
// nut "Ban lai phao hoa". Ten thanh vien chi ten, khong tien to vi tri.
export function HonorsSection({ state }: { state: FullState }) {
  const prizes = computePrizes(state);
  const [burstKey, setBurstKey] = useState(1);
  if (!prizes.allDecided || !prizes.champion) return null;
  const podium = (w: PrizeWinner | null, rank: '1' | '2' | '3', label: string, sub: string) => {
    if (!w) return null;
    const height = rank === '1' ? 'min-h-[150px]' : rank === '2' ? 'min-h-[120px]' : 'min-h-[105px]';
    const accent =
      rank === '1'
        ? 'border-amber-300 bg-gradient-to-b from-amber-300/90 via-amber-200/80 to-amber-100/70 text-amber-900'
        : rank === '2'
          ? 'border-slate-300 bg-gradient-to-b from-slate-200/90 via-slate-100/80 to-slate-50/70 text-slate-800'
          : 'border-orange-300 bg-gradient-to-b from-orange-300/80 via-orange-200/70 to-orange-100/60 text-orange-900';
    const medal = rank === '1' ? '🥇' : rank === '2' ? '🥈' : '🥉';
    return (
      <div className={`flex flex-col items-center rounded-t-2xl border-2 border-b-0 ${accent} px-2 pb-3 pt-4 ${height}`}>
        <p className="text-2xl">{medal}</p>
        <p className="mt-1 text-sm font-black uppercase tracking-wide">{label}</p>
        <p className="text-xs opacity-80">{sub}</p>
        <div className="mt-2 text-center">
          <HonoredTeam w={w} state={state} />
        </div>
      </div>
    );
  };
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#2e1065] via-[#4c1d95] to-[#6d28d9] p-5 text-white shadow-lg">
      <Fireworks burstKey={burstKey} />
      {/* Logo goc phai tren cua bang vinh danh */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={LOGO_DATA_URI} alt="Logo Phúc Long Badminton" className="absolute right-4 top-4 h-12 w-12 rounded-2xl object-cover shadow-lg ring-2 ring-amber-300/70" />
      <p className="text-center text-xs font-black uppercase tracking-[0.3em] text-amber-300">Phúc Long Badminton</p>
      <h2 className="mt-1 text-center text-3xl font-black uppercase tracking-wide text-white">Vinh danh</h2>
      <p className="mt-1 text-center text-sm font-semibold text-violet-200">Giải nội bộ Phúc Long Badminton lần 2 năm 2026</p>
      {/* Cup vang — logo o giua cup */}
      <div className="relative mx-auto mt-5 flex h-28 w-28 items-center justify-center">
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-dashed border-amber-300/60 [animation-duration:12s]" aria-hidden="true" />
        <span className="absolute inset-2 rounded-full bg-amber-400/20 blur-md" aria-hidden="true" />
        <span className="relative text-7xl" role="img" aria-label="Cúp vô địch">🏆</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={LOGO_DATA_URI}
          alt="Logo giải"
          className="absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-amber-600 object-cover shadow ring-1 ring-amber-300"
        />
      </div>
      {/* Buc: Nhat giua cao nhat, Nhi trai, dong Ba phai */}
      <div className="mt-6 grid grid-cols-3 items-end gap-2">
        {podium(prizes.runnerUp, '2', 'Giải Nhì', 'Đội thua chung kết')}
        {podium(prizes.champion, '1', 'Vô địch', 'Đội vô địch chung kết')}
        <div className="flex flex-col gap-2">
          {podium(prizes.third.bk1, '3', 'Giải Ba', 'Đội thua bán kết 1')}
          {podium(prizes.third.bk2, '3', 'Giải Ba', 'Đội thua bán kết 2')}
        </div>
      </div>
      {/* Khuyen khich: dai rieng duoi buc */}
      {prizes.fifth && (
        <div className="mt-3 rounded-2xl border border-amber-300/60 bg-white/95 p-3 text-center shadow">
          <p className="text-xs font-black uppercase tracking-widest text-amber-700">🎖️ Giải Khuyến khích · Hạng 5</p>
          <div className="mt-1">
            <HonoredTeam w={prizes.fifth} state={state} />
          </div>
        </div>
      )}
      <div className="mt-4 text-center">
        <button
          onClick={() => setBurstKey((k) => k + 1)}
          className="rounded-full bg-amber-400 px-5 py-2 text-sm font-black text-[#2e1065] shadow hover:bg-amber-300"
        >
          🎆 Bắn lại pháo hoa
        </button>
      </div>
    </div>
  );
}

// ---------------- Tab Tong quan (gom Gioi thieu) ----------------
export function OverviewTab({ state }: TabProps) {
  const [trailerOk, setTrailerOk] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/trailer.mp4', { method: 'HEAD' })
      .then((r) => alive && setTrailerOk(r.ok))
      .catch(() => alive && setTrailerOk(false));
    return () => {
      alive = false;
    };
  }, []);
  const drawn = state.draw_events.length;
  const finished = state.pairings.flatMap((p) => p.matches).filter((m) => m.status === 'finished').length;
  return (
    <div className="space-y-4">
      <HonorsSection state={state} />
      <Card className="border-violet-200 bg-gradient-to-b from-violet-50 to-white">
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO_DATA_URI} alt="Logo Phúc Long Badminton" className="h-20 w-20 shrink-0 rounded-2xl object-cover shadow" />
          <div>
            <h1 className="text-2xl font-black leading-tight text-[#2e1065]">{CLUB.name}</h1>
            <p className="text-sm font-semibold text-violet-700">{CLUB.since}</p>
            <p className="text-sm text-slate-600">{CLUB.system}</p>
            <a href={CLUB.youtube} target="_blank" rel="noreferrer" className="mt-1 inline-block text-sm font-semibold text-red-600 underline">
              YouTube: {CLUB.youtube.replace('https://www.youtube.com/', '')}
            </a>
          </div>
        </div>
        <div className="mt-4">
          <p className="mb-2 text-sm font-bold text-[#2e1065]">Các cơ sở</p>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
            {CLUB.branches.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ol>
        </div>
      </Card>

      <Card>
        <SectionTitle>Trailer giải đấu</SectionTitle>
        {trailerOk === null && <p className="text-sm text-slate-500">Đang kiểm tra video…</p>}
        {trailerOk === true && (
          <video controls playsInline preload="metadata" src="/trailer.mp4" className="aspect-video w-full rounded-xl bg-black" />
        )}
        {trailerOk === false && (
          <p className="rounded-xl bg-violet-50 p-3 text-sm text-slate-600">
            Video trailer sẽ hiển thị tại đây sau khi ban tổ chức tải file trailer lên (xem hướng dẫn trong README của repo).
          </p>
        )}
      </Card>

      <Card>
        <SectionTitle>Giải đấu đang tổ chức</SectionTitle>
        <p className="text-base font-bold text-[#2e1065]">{TOURNAMENT.name}</p>
        <p className="mt-1 text-sm text-slate-700">Thể thức: {TOURNAMENT.format}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
          <div className="rounded-xl bg-violet-50 p-3"><p className="font-bold text-[#2e1065]">{TOURNAMENT.teams} đội</p><p className="text-slate-600">{TOURNAMENT.totalPlayers} vận động viên</p></div>
          <div className="rounded-xl bg-violet-50 p-3"><p className="font-bold text-[#2e1065]">{TOURNAMENT.pairings} lượt đấu</p><p className="text-slate-600">{TOURNAMENT.totalMatches} trận · {TOURNAMENT.courts} sân</p></div>
          <div className="rounded-xl bg-violet-50 p-3"><p className="font-bold text-[#2e1065]">{TOURNAMENT.dateLabel}</p><p className="text-slate-600">Bắt đầu {TOURNAMENT.startLabel} · Trọng tài {TOURNAMENT.referee}</p></div>
          <div className="rounded-xl bg-violet-50 p-3"><p className="font-bold text-[#2e1065]">Bốc thăm: {drawn}/15 lượt</p><p className="text-slate-600">{state.draw_status.done ? 'Đã bốc xong' : 'Chưa bốc xong'}</p></div>
          <div className="rounded-xl bg-violet-50 p-3"><p className="font-bold text-[#2e1065]">Đã đấu: {finished}/{TOURNAMENT.totalMatches} trận</p><p className="text-slate-600">Dự kiến kết thúc {TOURNAMENT.expectedFinish}</p></div>
          <div className="rounded-xl bg-violet-50 p-3"><p className="font-bold text-[#2e1065]">{state.teams.length} đội · {state.players.length} VĐV</p><p className="text-slate-600">Nhánh 1: 3 đội · Nhánh 2: 2 đội</p></div>
        </div>
      </Card>

      <Card>
        <SectionTitle>Giải thưởng</SectionTitle>
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2"><span className="text-lg">🏆</span><span><b>Giải Nhất</b> — Cúp + huy chương + phong bì dưới 1 tỷ</span></div>
          <div className="flex items-center gap-2 rounded-xl bg-violet-50 px-3 py-2"><span className="text-lg">🥈</span><span><b>Giải Nhì</b> — Huy chương + phong bì dưới 500 triệu</span></div>
          <div className="flex items-center gap-2 rounded-xl bg-violet-50 px-3 py-2"><span className="text-lg">🥉</span><span><b>Đồng Giải Ba</b> — Huy chương + phong bì dưới 200 triệu</span></div>
          <div className="flex items-center gap-2 rounded-xl bg-violet-50 px-3 py-2"><span className="text-lg">🎖️</span><span><b>Giải Khuyến khích</b> — Huy chương + 10 cốc bia</span></div>
        </div>
        <p className="mt-2 text-xs text-slate-500">Từ play-off trở đi thua là bị loại. Đồng giải Ba: 2 đội thua bán kết, không đá tranh hạng 3.</p>
      </Card>
    </div>
  );
}

// ---------------- Tab Nhap doi & VDV ----------------
function PlayerRow({ p, state, act, confirm, notify }: { p: Player } & Pick<TabProps, 'state' | 'act' | 'confirm' | 'notify'>) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(p.name);
  const [replacing, setReplacing] = useState(false);
  const [repId, setRepId] = useState('');
  const [newName, setNewName] = useState('');
  const reserves = state.players.filter((x) => x.position === p.position && !x.is_official && !x.team_id);
  const saveName = async () => {
    if (!name.trim() || name.trim() === p.name) {
      setEditing(false);
      setName(p.name);
      return;
    }
    const s = await act('renamePlayer', { playerId: p.id, name: name.trim() });
    if (s) notify(`Đã đổi tên thành ${name.trim()}.`);
    setEditing(false);
  };
  const doReplace = async () => {
    if (!repId && !newName.trim()) {
      notify('Chọn dự bị hoặc nhập tên mới để thay.', true);
      return;
    }
    const s = await act('replacePlayer', { playerId: p.id, replacementId: repId ? Number(repId) : undefined, newName: newName.trim() || undefined });
    if (s) {
      notify('Đã thay vận động viên, giữ nguyên đội.');
      setReplacing(false);
      setRepId('');
      setNewName('');
    }
  };
  return (
    <div className="rounded-xl border border-violet-100 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        {editing ? (
          <input value={name} onChange={(e) => setName(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-violet-300 px-2 py-1 text-sm" />
        ) : (
          <span className="font-bold text-slate-800">{p.name}</span>
        )}
        {p.team_id ? (
          <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-700">Đội {p.team_id}</span>
        ) : (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500">Chưa xếp đội</span>
        )}
        {p.is_official ? null : <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">Dự bị</span>}
        <span className="ml-auto flex gap-1">
          {editing ? (
            <button onClick={saveName} className="rounded-lg bg-[#5011a0] px-2 py-1 text-xs font-bold text-white">Lưu</button>
          ) : (
            <button onClick={() => setEditing(true)} className="rounded-lg bg-violet-100 px-2 py-1 text-xs font-bold text-violet-700">Đổi tên</button>
          )}
          {p.is_official && p.team_id && (
            <button onClick={() => setReplacing(!replacing)} className="rounded-lg bg-violet-100 px-2 py-1 text-xs font-bold text-violet-700">Thay người</button>
          )}
          <button
            onClick={() =>
              confirm('Xóa vận động viên?', `Xóa ${p.name} khỏi danh sách. Chỉ xóa được khi chưa xếp đội và chưa có lượt bốc thăm.`, async () => {
                const s = await act('deletePlayer', { playerId: p.id });
                if (s) notify(`Đã xóa ${p.name}.`);
              })
            }
            className="rounded-lg bg-red-100 px-2 py-1 text-xs font-bold text-red-700"
          >
            Xóa
          </button>
        </span>
      </div>
      {replacing && (
        <div className="mt-2 space-y-2 rounded-lg bg-violet-50 p-2 text-sm">
          <label className="block">
            <span className="font-semibold">Chọn dự bị cùng vị trí</span>
            <select value={repId} onChange={(e) => setRepId(e.target.value)} className="mt-1 w-full rounded-lg border border-violet-300 px-2 py-1">
              <option value="">— Chọn dự bị —</option>
              {reserves.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-semibold">Hoặc nhập tên mới</span>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Tên vận động viên mới" className="mt-1 w-full rounded-lg border border-violet-300 px-2 py-1" />
          </label>
          <button onClick={doReplace} className="rounded-lg bg-[#5011a0] px-3 py-1.5 text-xs font-bold text-white">Xác nhận thay</button>
        </div>
      )}
    </div>
  );
}

export function RosterTab({ state, act, confirm, notify }: TabProps) {
  const [newName, setNewName] = useState('');
  const [newPos, setNewPos] = useState<Position>('A');
  const addPlayer = async () => {
    if (!newName.trim()) {
      notify('Nhập tên vận động viên trước.', true);
      return;
    }
    const s = await act('addPlayer', { name: newName.trim(), position: newPos });
    if (s) {
      notify(`Đã thêm ${newName.trim()} (${POSITION_LABEL[newPos]}).`);
      setNewName('');
    }
  };
  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle>Thêm vận động viên</SectionTitle>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Tên vận động viên" className="flex-1 rounded-xl border border-violet-300 px-3 py-2 text-sm" />
          <select value={newPos} onChange={(e) => setNewPos(e.target.value as Position)} className="rounded-xl border border-violet-300 px-3 py-2 text-sm">
            {POSITIONS.map((pos) => (
              <option key={pos} value={pos}>Vị trí {POSITION_LABEL[pos]}</option>
            ))}
          </select>
          <button onClick={addPlayer} className="rounded-xl bg-[#5011a0] px-4 py-2 text-sm font-bold text-white">Thêm</button>
        </div>
        <p className="mt-2 text-xs text-slate-500">Nếu vị trí đã đủ 5 chính thức, người mới vào danh sách dự bị. Chỉ 5 chính thức mỗi vị trí được bốc thăm.</p>
      </Card>
      {POSITIONS.map((pos) => {
        const list = state.players.filter((p) => p.position === pos);
        const officials = list.filter((p) => p.is_official).length;
        return (
          <Card key={pos}>
            <div className="mb-2 flex items-center gap-2">
              <h3 className="font-extrabold text-[#2e1065]">Vị trí {POSITION_LABEL[pos]}</h3>
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${officials >= 5 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                {officials}/5 chính thức
              </span>
            </div>
            <div className="space-y-2">
              {list.map((p) => (
                <PlayerRow key={p.id} p={p} state={state} act={act} confirm={confirm} notify={notify} />
              ))}
            </div>
            <div className="mt-2 text-xs text-slate-500">Đổi vị trí chỉ được khi vận động viên chưa xếp đội — dùng nút bên dưới (chọn vị trí mới cho từng người chưa xếp đội).</div>
            <div className="mt-1 flex flex-wrap gap-2">
              {list.filter((p) => !p.team_id).map((p) => (
                <span key={p.id} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs">
                  {p.name}
                  <select
                    value={p.position}
                    onChange={async (e) => {
                      const s = await act('changePosition', { playerId: p.id, position: e.target.value });
                      if (s) notify(`Đã đổi ${p.name} sang vị trí ${POSITION_LABEL[e.target.value as Position]}.`);
                    }}
                    className="rounded border border-slate-300 bg-white px-1 py-0.5 text-xs"
                  >
                    {POSITIONS.map((pp) => (
                      <option key={pp} value={pp}>{POSITION_LABEL[pp]}</option>
                    ))}
                  </select>
                </span>
              ))}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

// ---------------- Tab Boc tham ----------------
export function DrawTab({ state, act, confirm, notify, onDrawn, busy, now }: TabProps) {
  const [swapA, setSwapA] = useState('');
  const [swapB, setSwapB] = useState('');
  const [showRoster, setShowRoster] = useState(false);
  const [redrawEventId, setRedrawEventId] = useState('');
  const ds = state.draw_status;
  const currentWoman = ds.round && ds.turn >= 1 && ds.turn <= 5
    ? state.teams[ds.turn - 1]?.members.find((m) => m.position === 'Nu')
    : null;

  const doDraw = async () => {
    const before = state.draw_events.length;
    const s = await act('drawNext');
    if (s && s.draw_events.length > before) {
      const ev = s.draw_events[s.draw_events.length - 1];
      onDrawn?.(ev.team_id, ev.player_name);
    }
  };

  const doSwap = async () => {
    if (!swapA || !swapB) {
      notify('Chọn đủ 2 vận động viên để đổi chỗ.', true);
      return;
    }
    const s = await act('swapPlayers', { playerAId: Number(swapA), playerBId: Number(swapB) });
    if (s) {
      notify('Đã đổi chỗ 2 vận động viên.');
      setSwapA('');
      setSwapB('');
    }
  };

  const assignedMen = state.players.filter((p) => p.position !== 'Nu' && p.team_id);
  const swapCandidates = state.players.filter((p) => p.position !== 'Nu' && p.team_id);
  const lastTurnByRound: Record<string, number> = {};
  for (const ev of state.draw_events) lastTurnByRound[ev.round] = Math.max(lastTurnByRound[ev.round] ?? 0, ev.turn);
  const anyMatchStarted = state.pairings.some((p) => p.matches.some((m) => m.status !== 'scheduled'));

  return (
    <div className="space-y-4">
      {/* Nhap doi & VDV — thu gon sau nut "Mo sua doi & VDV" */}
      <Card>
        <button onClick={() => setShowRoster(!showRoster)} className="flex w-full items-center justify-between text-left">
          <span className="text-lg font-extrabold text-[#2e1065]">Nhập đội &amp; vận động viên</span>
          <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-700">{showRoster ? 'Đóng ▲' : 'Mở sửa đội & VĐV ▾'}</span>
        </button>
        {showRoster && (
          <div className="mt-3 border-t border-violet-100 pt-3">
            <RosterTab state={state} act={act} confirm={confirm} notify={notify} now={now} busy={busy} onDrawn={onDrawn} />
          </div>
        )}
      </Card>
      {ds.blocked_reason && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">{ds.blocked_reason}</div>
      )}
      <Card>
        <SectionTitle>Bốc thăm chia đội</SectionTitle>
        <p className="text-sm text-slate-700">
          5 nữ bốc thăm trực tiếp: vòng A → vòng B1 → vòng B2, mỗi vòng 5 lượt. Đã bốc <b>{state.draw_events.length}/15</b> lượt.
        </p>
        {ds.done ? (
          <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-700">Đã bốc thăm xong 15 lượt — 5 đội đã đủ 4 người.</p>
        ) : (
          <div className="mt-3">
            <p className="text-sm">
              Lượt tiếp theo: <b>Vòng {ds.round === 'Nu' ? 'Nữ' : ds.round} · Lượt {ds.turn}</b>
              {currentWoman ? <> — <b>{currentWoman.name}</b> (Đội {ds.turn}) bốc</> : null}
            </p>
            <button onClick={doDraw} disabled={busy} className="mt-2 w-full rounded-xl bg-[#5011a0] px-4 py-3 text-base font-black text-white disabled:opacity-50 sm:w-auto">
              Bốc thăm lượt này
            </button>
          </div>
        )}
        <div className="mt-4">
          <button
            onClick={() =>
              confirm(
                'Đặt lại toàn bộ bốc thăm?',
                'Sẽ xóa toàn bộ kết quả bốc thăm, đội đã xếp, nhánh, nhật ký bốc thăm, điểm và kết quả tung xu các trận đã đánh (nếu có) để bốc lại từ đầu; đồng thời mở khóa chia nhánh và "Bốc lại 1 lượt", đưa cả 5 đội về "Chưa xếp nhánh". Dùng để bốc thử thoải mái trước ngày thi đấu, rồi đặt lại trước giờ bốc chính thức.',
                async () => {
                  const s = await act('resetDraw');
                  if (s) notify('Đã đặt lại bốc thăm — sẵn sàng bốc lại từ đầu.');
                },
              )
            }
            className="rounded-xl border-2 border-red-300 bg-red-50 px-4 py-2 text-sm font-bold text-red-700"
          >
            Đặt lại bốc thăm
          </button>
        </div>
      </Card>

      <Card>
        <SectionTitle>Các đội đã bốc</SectionTitle>
        <div className="space-y-3">
          {state.teams.map((t) => (
            <div key={t.id} className="rounded-xl border border-violet-100 p-3">
              <p className="font-extrabold text-[#2e1065]">{t.name}</p>
              <div className="mt-1 grid grid-cols-2 gap-1 text-sm sm:grid-cols-4">
                {POSITIONS.map((pos) => {
                  const m = t.members.find((x) => x.position === pos);
                  return (
                    <div key={pos} className="rounded-lg bg-violet-50 px-2 py-1">
                      <span className="font-bold text-violet-700">{POSITION_LABEL[pos]}: </span>
                      {m ? m.name : <span className="text-slate-400">chưa bốc</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <SectionTitle>Nhật ký bốc thăm</SectionTitle>
        {state.draw_events.length === 0 && <p className="text-sm text-slate-500">Chưa có lượt bốc nào.</p>}
        <ol className="space-y-2">
          {state.draw_events.map((ev) => (
            <li key={ev.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-violet-50 px-3 py-2 text-sm">
              <span className="font-bold text-[#2e1065]">Vòng {ev.round} · Lượt {ev.turn}</span>
              <span>{ev.woman_name} bốc được <b>{ev.player_name}</b> (Đội {ev.team_id})</span>
            </li>
          ))}
        </ol>
      </Card>

      {/* Boc lai 1 luot: ca giai chi dung 1 lan, chi khi chua co tran nao
          bat dau; chon 1 luot da boc de doi VDV voi luot cuoi cung cua
          cung vong (luot cuoi vong khong boc lai duoc). */}
      {state.draw_events.length > 0 && (
        <Card>
          <SectionTitle>Bốc lại 1 lượt</SectionTitle>
          {state.flags.redraw_used ? (
            <p className="text-sm font-bold text-slate-500">Đã dùng &quot;Bốc lại 1 lượt&quot; rồi (mỗi giải chỉ được 1 lần).</p>
          ) : anyMatchStarted ? (
            <p className="text-sm text-slate-500">Giải đã bắt đầu, không bốc lại được nữa.</p>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row">
              <select value={redrawEventId} onChange={(e) => setRedrawEventId(e.target.value)} className="flex-1 rounded-xl border border-violet-300 px-3 py-2 text-sm">
                <option value="">— Chọn lượt muốn bốc lại —</option>
                {state.draw_events
                  .filter((ev) => lastTurnByRound[ev.round] !== ev.turn)
                  .map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      Vòng {ev.round} · Lượt {ev.turn} — {ev.woman_name} bốc được {ev.player_name} (Đội {ev.team_id})
                    </option>
                  ))}
              </select>
              <button
                disabled={!redrawEventId}
                onClick={() => {
                  const ev = state.draw_events.find((x) => x.id === Number(redrawEventId));
                  if (!ev) return;
                  confirm(
                    'Bốc lại lượt này?',
                    `Lượt ${ev.turn} vòng ${ev.round} (${ev.woman_name} bốc được ${ev.player_name}) sẽ đổi vận động viên với lượt sau cùng vòng. Chỉ dùng được 1 lần trong cả giải.`,
                    async () => {
                      const s = await act('redrawDraw', { eventId: ev.id });
                      if (s) {
                        notify('Đã bốc lại lượt này.');
                        setRedrawEventId('');
                      }
                    },
                  );
                }}
                className="rounded-xl bg-[#5011a0] px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
              >
                Bốc lại 1 lượt
              </button>
            </div>
          )}
          <p className="mt-2 text-xs text-slate-500">Lượt cuối cùng của mỗi vòng không bốc lại được. Đổi với lượt sau cùng vòng.</p>
        </Card>
      )}

      <Card>
        <SectionTitle>Đổi chỗ 2 vận động viên cùng vị trí</SectionTitle>
        <div className="flex flex-col gap-2 sm:flex-row">
          <select value={swapA} onChange={(e) => setSwapA(e.target.value)} className="flex-1 rounded-xl border border-violet-300 px-3 py-2 text-sm">
            <option value="">— Chọn người thứ nhất —</option>
            {swapCandidates.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({POSITION_LABEL[p.position]} · Đội {p.team_id})</option>
            ))}
          </select>
          <select value={swapB} onChange={(e) => setSwapB(e.target.value)} className="flex-1 rounded-xl border border-violet-300 px-3 py-2 text-sm">
            <option value="">— Chọn người thứ hai —</option>
            {swapCandidates.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({POSITION_LABEL[p.position]} · Đội {p.team_id})</option>
            ))}
          </select>
          <button onClick={doSwap} className="rounded-xl bg-[#5011a0] px-4 py-2 text-sm font-bold text-white">Đổi chỗ</button>
        </div>
        <p className="mt-2 text-xs text-slate-500">Chỉ đổi được 2 người cùng vị trí, khác đội. Đã bốc {assignedMen.length} nam vào đội.</p>
      </Card>

      <Card>
        <SectionTitle>Xếp nhánh đấu</SectionTitle>
        <p className="mb-2 text-sm text-slate-600">Nhánh 1 tối đa 3 đội, Nhánh 2 tối đa 2 đội. Xếp sau khi bốc thăm xong.</p>
        {ds.done && !state.flags.branch_locked && (
          <button
            onClick={() =>
              confirm(
                'Chia nhánh ngẫu nhiên?',
                'Hệ thống sẽ xáo ngẫu nhiên: 3 đội vào Nhánh 1, 2 đội vào Nhánh 2. Bấm 1 lần là khóa lại — chỉ mở ra khi "Đặt lại bốc thăm". Vẫn chỉnh tay từng đội bên dưới trước khi bấm.',
                async () => {
                  const s = await act('randomizeBranches');
                  if (s) notify('Đã chia nhánh ngẫu nhiên.');
                },
              )
            }
            className="mb-3 w-full rounded-xl bg-[#5011a0] px-4 py-3 text-base font-black text-white sm:w-auto"
          >
            Chia Nhánh
          </button>
        )}
        {ds.done && state.flags.branch_locked && (
          <p className="mb-2 rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-700">Đã chia nhánh (đã khóa). Muốn chia lại hãy &quot;Đặt lại bốc thăm&quot;.</p>
        )}
        {!ds.done && <p className="mb-2 text-xs text-slate-500">Bốc thăm xong 15 lượt sẽ hiện nút chia nhánh ngẫu nhiên.</p>}
        <div className="space-y-2">
          {state.teams.map((t) => (
            <div key={t.id} className="flex items-center gap-2 text-sm">
              <span className="w-14 font-bold text-[#2e1065]">{t.name}</span>
              <select
                value={t.branch ?? ''}
                disabled={state.flags.branch_locked}
                onChange={async (e) => {
                  const v = e.target.value === '' ? null : e.target.value;
                  const s = await act('setTeamBranch', { teamId: t.id, branch: v });
                  if (s) notify(v ? `${t.name} vào Nhánh ${v === 'N1' ? '1' : '2'}.` : `${t.name} chưa xếp nhánh.`);
                }}
                className="rounded-lg border border-violet-300 px-2 py-1 disabled:opacity-50"
              >
                <option value="">Chưa xếp nhánh</option>
                <option value="N1">Nhánh 1</option>
                <option value="N2">Nhánh 2</option>
              </select>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ---------------- Tab Lich thi dau ----------------
// Luoi san vong nhanh (gio co dinh theo lich da chot): moi o la 1 tran
// (ma luot + so tran) hoac null = "Cho doi chung" (doi chung cua 2 luot
// Nhanh 1 dang ban dau o san ben, khong the co mat o 2 san cung luc).
// Lich bat dau tu Luot 1 (N1-01) luc 08:30; moi luot danh lan luot
// Tran 1 -> Tran 2 -> Tran 3 -> Tran 4. San 1 danh Nhanh 1, San 2 danh
// Nhanh 2; Nhanh 2 xong luc 09:30 thi San 2 phu danh Nhanh 1 luon
// (nhan Luot 3, dan xen voi Luot 2 o San 1). Vong nhanh ket thuc 11:00,
// khong nghi trua — lich chay xuyen suot den chung ket 15:35.
// Nhan noi dung tran (Đôi Nam...) suy tu so tran — xem matchContentLabel.
const BRANCH_GRID: [string, { tie: string; no: number } | null, { tie: string; no: number } | null][] = [
  ['08:30–08:45', { tie: 'N1-01', no: 1 }, { tie: 'N2-01', no: 1 }],
  ['08:45–09:00', { tie: 'N1-01', no: 2 }, { tie: 'N2-01', no: 2 }],
  ['09:00–09:15', { tie: 'N1-01', no: 3 }, { tie: 'N2-01', no: 3 }],
  ['09:15–09:30', { tie: 'N1-01', no: 4 }, { tie: 'N2-01', no: 4 }],
  ['09:30–09:45', { tie: 'N1-02', no: 1 }, null],
  ['09:45–10:00', { tie: 'N1-02', no: 2 }, { tie: 'N1-03', no: 1 }],
  ['10:00–10:15', { tie: 'N1-02', no: 3 }, null],
  ['10:15–10:30', null, { tie: 'N1-03', no: 2 }],
  ['10:30–10:45', { tie: 'N1-02', no: 4 }, { tie: 'N1-03', no: 3 }],
  ['10:45–11:00', null, { tie: 'N1-03', no: 4 }],
];

function GridCell({ cell }: { cell: { tie: string; no: number } | null }) {
  if (!cell) return <td className="text-slate-400">Chờ đội chung</td>;
  return (
    <td className="font-semibold">
      {cell.tie} · Trận {cell.no}
      <span className="block text-xs font-semibold text-slate-500">{matchContentLabel(cell.no)}</span>
    </td>
  );
}

export function ScheduleTab({ state }: TabProps) {
  // Lich chi co sau khi boc tham xong 15/15 VA da chia nhanh (3 doi N1,
  // 2 doi N2) — truoc do chi bao trang thai, khong hien lich voi doi
  // chua xac dinh (logic o buildFlatSchedule).
  const sched = buildFlatSchedule(state);
  const intro = (
    <Card>
      <p className="text-sm text-slate-700">
        <b>{TOURNAMENT.dateLabel}</b> · Bắt đầu <b>{TOURNAMENT.startLabel}</b> · Trọng tài chính <b>{TOURNAMENT.referee}</b> · <b>{TOURNAMENT.courts} sân</b> · Vòng nhánh 08:30–11:00, mỗi trận 15 phút; lịch chạy <b>xuyên suốt, không nghỉ trưa</b> — play-off 11:15, bán kết 12:30–14:10, chung kết 14:25–15:35.
      </p>
      <p className="mt-2 text-sm text-slate-700">
        Giờ hiển thị chỉ là <b>dự kiến</b> — trận có thể nhanh hoặc chậm hơn. Khi trận đầu tiên bắt đầu, giờ bắt đầu thực tế đó làm <b>mốc chuẩn</b> và các trận sau tự dời theo giờ kết thúc thật. Giờ bắt đầu và kết thúc thực tế của mỗi trận được ghi lại vào số liệu.
      </p>
    </Card>
  );
  if (!sched.ready) {
    const msg = !state.draw_status.done
      ? `Chưa có lịch thi đấu. Lịch chỉ được lập sau khi bốc thăm xong 15/15 lượt và chia nhánh xong. Hiện bốc thăm mới được ${sched.drawnCount}/15 lượt — hãy sang tab Bốc thăm để bốc thăm trước, bốc xong bấm Chia Nhánh thì lịch thi đấu mới hiện ở đây.`
      : 'Đã bốc thăm xong 15/15 lượt nhưng chưa chia nhánh. Hãy sang tab Bốc thăm bấm Chia Nhánh (3 đội Nhánh 1, 2 đội Nhánh 2) — chia nhánh xong lịch thi đấu mới hiện ở đây.';
    return (
      <div className="space-y-4">
        {intro}
        <Card>
          <SectionTitle>Lịch thi đấu</SectionTitle>
          <p className="mt-1 text-sm text-slate-600">{msg}</p>
        </Card>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {intro}
      <Card>
        <SectionTitle>Sơ đồ sân vòng nhánh (08:30–11:00)</SectionTitle>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-sm">
            <thead>
              <tr className="text-left text-slate-500">
                <th className="py-1">Giờ</th>
                <th>Sân 1 · Nhánh 1</th>
                <th>Sân 2 · Nhánh 2 → phụ Nhánh 1</th>
              </tr>
            </thead>
            <tbody>
              {BRANCH_GRID.map(([time, c1, c2]) => (
                <tr key={time} className="border-t border-violet-50">
                  <td className="py-1.5 font-black text-[#2e1065]">{time}</td>
                  <GridCell cell={c1} />
                  <GridCell cell={c2} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-500">Lịch bắt đầu từ Lượt 1 lúc 08:30; mỗi lượt đánh lần lượt Trận 1 → Trận 2 → Trận 3 → Trận 4. Sân 1 đánh Nhánh 1, Sân 2 đánh Nhánh 2. Nhánh 2 chỉ có 1 lượt nên xong lúc 09:30 — từ đó Sân 2 phụ đánh Nhánh 1 luôn (nhận Lượt 3, đan xen với Lượt 2 ở Sân 1) để 2 sân chạy liên tục, không trống sân cho đến chung kết. Chỉ có 4 ô “Chờ đội chung”: lúc đó đội chung của 2 lượt Nhánh 1 đang bận đấu ở sân bên, không thể có mặt ở 2 sân cùng lúc.</p>
        <p className="mt-2 text-xs text-slate-500">Không nghỉ trưa — vòng nhánh xong là đánh tiếp luôn. Play-off PO-01: Trận 1 + Trận 2 lúc 11:15 (2 sân), Trận 3 lúc 11:45, Trận 4 lúc 12:10 (kết thúc 12:25). Bán kết: BK-02 Trận 1 + 2 lúc 12:30 · BK-01 Trận 1 + 2 lúc 12:50 · BK-02 Trận 3 lúc 13:10 · BK-01 Trận 3 lúc 13:30 · cả 2 Trận 4 lúc 13:55 (kết thúc 14:10). Chung kết CK-01: Trận 1 + Trận 2 lúc 14:25 · Trận 3 lúc 14:55 · Trận 4 lúc 15:20 (kết thúc 15:35).</p>
      </Card>
      <Card>
        <SectionTitle>Thứ tự thi đấu — từ trận đầu đến trận cuối</SectionTitle>
        <p className="mb-2 text-sm text-slate-600">
          Toàn bộ 32 trận xếp lần lượt theo giờ bắt đầu dự kiến: các trận đấu trước nằm ở trên, càng xuống dưới càng về cuối ngày, trận cuối cùng là Trận 4 của chung kết. Hai trận cùng giờ chạy song song ở 2 sân.
        </p>
        <div className="space-y-1">
          {sched.items.map(({ p, m }) => (
            <div key={m.id}>
              <div className="flex flex-wrap items-center gap-2 rounded-lg bg-violet-50 px-2 py-1.5 text-sm">
                <span className="w-44 font-semibold">
                  <span className="font-black text-[#2e1065]">{fmtTimeVN(m.projected_start)}</span> · Sân {m.court} · {p.id} · Trận {m.match_no}
                </span>
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-800">{matchContentLabel(m.match_no)}</span>
                <span className="flex-1">{m.pair_a ?? '—'} vs {m.pair_b ?? '—'}</span>
                <ScoreLine m={m} />
                {m.match_no === 4 && m.score_a != null && m.score_b != null && (
                  <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-800">Tổng {m.score_a}–{m.score_b}</span>
                )}
                <span className="text-slate-500">
                  – {fmtTimeVN(m.projected_end)}
                  {m.status === 'scheduled' && <span className="ml-1 text-xs">(dự kiến)</span>}
                  {m.status === 'live' && m.started_at && (
                    <span className="ml-1 text-xs font-bold text-amber-700">(bắt đầu thực tế {fmtTimeVN(m.started_at)})</span>
                  )}
                  {m.status === 'finished' && m.duration_seconds != null && (
                    <span className="ml-1 text-xs font-bold text-emerald-700">(thực tế · {fmtClock(m.duration_seconds)})</span>
                  )}
                </span>
                <StatusBadge status={m.status} />
              </div>
              {m.match_no === 4 && <TieWinnerBanner p={p} />}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ---------------- Tab Live Score theo san ----------------
// Moi san co 1 tran hien tai (dang dau hoac sap dau som nhat). Trong tai
// bam "Toi la trong tai tran nay" de mo khoa bam diem cho dung san do;
// 2 san doc lap. Tung xu that ngoai san, ghi ket qua bang wizard 4 buoc.
function pairMemberNames(state: FullState, p: PairingState, matchNo: number, teamId: number | null): [string | null, string | null] {
  if (!teamId) return [null, null];
  const md = MATCH_DEFS.find((x) => x.no === matchNo);
  if (!md) return [null, null];
  const team = state.teams.find((t) => t.id === teamId);
  if (!team) return [null, null];
  return [
    team.members.find((x) => x.position === md.pair[0])?.name ?? null,
    team.members.find((x) => x.position === md.pair[1])?.name ?? null,
  ];
}

// Tran truoc trong cung luot da xong chua (de biet tran nay co the bat dau).
function predecessorsDone(p: PairingState, m: MatchState): boolean {
  if (m.match_no <= 2) return true;
  if (m.match_no === 3) {
    const m1 = p.matches.find((x) => x.match_no === 1);
    const m2 = p.matches.find((x) => x.match_no === 2);
    return m1?.status === 'finished' && m2?.status === 'finished';
  }
  return p.matches.filter((x) => x.match_no !== 4).every((x) => x.status === 'finished');
}

function findCourtMatch(state: FullState, court: number): { p: PairingState; m: MatchState; upcoming: boolean } | null {
  const all: { p: PairingState; m: MatchState }[] = [];
  for (const p of state.pairings) for (const m of p.matches) all.push({ p, m });
  const live = all.find(({ m }) => m.status === 'live' && m.court === court);
  if (live) return { ...live, upcoming: false };
  const upcoming = all
    .filter(({ p, m }) => m.status === 'scheduled' && m.court === court && p.team_a_id != null && p.team_b_id != null)
    .sort((a, b) => (a.m.projected_start ?? '').localeCompare(b.m.projected_start ?? ''));
  if (upcoming.length > 0) return { ...upcoming[0], upcoming: true };
  return null;
}

function PairNames({ state, p, m, side }: { state: FullState; p: PairingState; m: MatchState; side: 'a' | 'b' }) {
  const teamId = side === 'a' ? p.team_a_id : p.team_b_id;
  const [n1, n2] = pairMemberNames(state, p, m.match_no, teamId);
  if (!n1 && !n2) return <span className="text-slate-400">—</span>;
  const render = (n: string | null) => {
    if (!n) return null;
    const isServer = m.server_name === n;
    return (
      <span key={n} className={isServer ? 'font-black text-[#2e1065] underline decoration-amber-500 decoration-2 underline-offset-2' : ''}>
        {n}
      </span>
    );
  };
  return (
    <span>
      {render(n1)}
      {n1 && n2 ? ' + ' : ''}
      {render(n2)}
    </span>
  );
}

interface WizardState {
  matchId: string;
  pairingId: string;
  step: 1 | 2 | 3 | 4;
  winnerTeam: number | null;
  choice: 'serve' | 'court' | null;
  serveTeam: number | null;
  firstServer: string;
  firstReceiver: string;
}

function CourtCard({
  court,
  state,
  act,
  confirm,
  notify,
  now,
  isRef,
  onToggleRef,
  onStartMatch,
  onOpenWizard,
}: {
  court: number;
  state: FullState;
  act: TabProps['act'];
  confirm: TabProps['confirm'];
  notify: TabProps['notify'];
  now: number;
  isRef: boolean;
  onToggleRef: () => void;
  onStartMatch: (m: MatchState, p: PairingState) => void;
  onOpenWizard: (m: MatchState, p: PairingState) => void;
}) {
  const found = findCourtMatch(state, court);
  const [inA, setInA] = useState('');
  const [inB, setInB] = useState('');
  if (!found) {
    return (
      <Card>
        <SectionTitle>Sân {court}</SectionTitle>
        <p className="text-sm text-slate-500">Chưa có trận đấu trên sân này.</p>
      </Card>
    );
  }
  const { p, m, upcoming } = found;
  const elapsed = m.status === 'live' && m.started_at ? Math.floor((now - new Date(m.started_at).getTime()) / 1000) : null;
  const ready = predecessorsDone(p, m);
  const saveManual = async () => {
    const a = Number(inA);
    const b = Number(inB);
    if (inA === '' || inB === '' || !Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) {
      notify('Nhập đủ 2 số điểm (số nguyên không âm).', true);
      return;
    }
    const s = await act('setContentScore', { matchId: m.id, scoreA: a, scoreB: b });
    if (s) {
      notify('Đã lưu điểm.');
      setInA('');
      setInB('');
    }
  };
  return (
    <Card className={m.status === 'live' ? 'border-amber-400' : ''}>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-extrabold text-[#2e1065]">Sân {court}</h3>
        <StatusBadge status={m.status} />
        <span className="text-sm font-bold text-slate-600">
          {p.label} · {p.id} · Trận {m.match_no}
        </span>
        <span className="ml-auto text-sm font-semibold text-slate-600">
          {m.status === 'live' && elapsed != null ? `Đồng hồ: ${fmtClock(elapsed)}` : m.duration_seconds != null ? `Thời lượng: ${fmtClock(m.duration_seconds)}` : `Dự kiến ${fmtTimeVN(m.projected_start)}`}
        </span>
      </div>
      {upcoming && <p className="mt-1 text-xs font-bold text-violet-600">Sắp đấu {ready ? '' : '· chờ trận trước kết thúc'}</p>}
      <p className="mt-2 text-sm font-bold">
        {p.team_a_name ?? 'Chưa xếp đội'} <span className="text-slate-400">vs</span> {p.team_b_name ?? 'Chưa xếp đội'}
      </p>
      <div className="mt-1 space-y-1 text-sm">
        <p>
          <span className="text-slate-500">{p.team_a_name ?? '—'}: </span>
          <PairNames state={state} p={p} m={m} side="a" />
        </p>
        <p>
          <span className="text-slate-500">{p.team_b_name ?? '—'}: </span>
          <PairNames state={state} p={p} m={m} side="b" />
        </p>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <span className="text-3xl font-black text-[#2e1065]">
          <ScoreLine m={m} />
        </span>
        {m.match_no === 4 && m.score_a != null && m.score_b != null && (
          <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-800">Tổng {m.score_a}–{m.score_b}</span>
        )}
        {m.status === 'finished' && <span className="text-xs font-bold text-emerald-700">Đã đấu xong</span>}
      </div>
      {/* Tung xu: 1 dong tom tat + nut "Sua lai"; chua ghi thi hien goi y. */}
      {m.toss ? (
        <p className="mt-2 rounded-xl bg-violet-50 px-3 py-2 text-sm">
          <span className="font-bold text-[#2e1065]">Tung xu:</span> Đội {m.toss.winnerTeam} thắng, {m.toss.choice === 'serve' ? 'phát cầu trước' : 'chọn sân'} · Giao: <b>{m.toss.firstServer}</b> · Nhận: <b>{m.toss.firstReceiver}</b>
          <button onClick={() => onOpenWizard(m, p)} className="ml-2 font-bold text-violet-700 underline">Sửa lại</button>
        </p>
      ) : (
        m.status !== 'scheduled' && (
          <p className="mt-2 text-xs text-slate-500">
            Ghi tung xu để hiện người giao cầu.{' '}
            <button onClick={() => onOpenWizard(m, p)} className="font-bold text-violet-700 underline">Ghi tung xu</button>
          </p>
        )
      )}
      {/* Che do trong tai theo san */}
      {!isRef ? (
        <button onClick={onToggleRef} className="mt-3 w-full rounded-xl bg-[#5011a0] px-4 py-2.5 text-sm font-black text-white">
          Tôi là trọng tài trận này
        </button>
      ) : (
        <div className="mt-3 space-y-2 rounded-xl border border-violet-200 bg-violet-50/60 p-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-black uppercase tracking-wide text-violet-700">Trọng tài sân {court}</p>
            <button onClick={onToggleRef} className="text-xs font-bold text-slate-500 underline">Thoát chế độ trọng tài</button>
          </div>
          {/* Ban bam diem trong tai: luoi 2 cot theo 2 doi — moi cot: ten
              doi o tren, nut +1 TO phia tren, nut −1 ngay duoi +1 cung doi;
              nut Hoan tac tach rieng 1 hang full-width o duoi cung.
              touch-manipulation chong phong to khi bam nhanh lien tuc. */}
          <div className="mx-auto grid max-w-xl grid-cols-2 gap-2">
            <div className="flex min-w-0 flex-col gap-2">
              <p className="text-center text-sm font-extrabold text-violet-700">{p.team_a_name ?? '—'}</p>
              <button onClick={() => act('tapScore', { matchId: m.id, side: 'a', delta: 1 })} className="min-h-[4.6rem] w-full touch-manipulation rounded-xl bg-[#5011a0] text-3xl font-black text-white">+1</button>
              <button onClick={() => act('tapScore', { matchId: m.id, side: 'a', delta: -1 })} className="min-h-[3.1rem] w-full touch-manipulation rounded-xl bg-violet-100 text-xl font-bold text-violet-700">−1</button>
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <p className="text-center text-sm font-extrabold text-violet-700">{p.team_b_name ?? '—'}</p>
              <button onClick={() => act('tapScore', { matchId: m.id, side: 'b', delta: 1 })} className="min-h-[4.6rem] w-full touch-manipulation rounded-xl bg-[#5011a0] text-3xl font-black text-white">+1</button>
              <button onClick={() => act('tapScore', { matchId: m.id, side: 'b', delta: -1 })} className="min-h-[3.1rem] w-full touch-manipulation rounded-xl bg-violet-100 text-xl font-bold text-violet-700">−1</button>
            </div>
          </div>
          <button onClick={() => act('undoLastPoint', { matchId: m.id })} className="mx-auto mt-2 block min-h-11 w-full max-w-xl touch-manipulation rounded-xl bg-violet-100 text-sm font-bold text-violet-700">Hoàn tác</button>
          <div className="flex flex-wrap items-center gap-2">
            <input value={inA} onChange={(e) => setInA(e.target.value)} inputMode="numeric" placeholder="Điểm trái" className="w-24 rounded-lg border border-violet-300 bg-white px-2 py-1.5 text-sm" />
            <span className="font-bold">–</span>
            <input value={inB} onChange={(e) => setInB(e.target.value)} inputMode="numeric" placeholder="Điểm phải" className="w-24 rounded-lg border border-violet-300 bg-white px-2 py-1.5 text-sm" />
            <button onClick={saveManual} className="rounded-lg bg-[#5011a0] px-3 py-1.5 text-sm font-bold text-white">Lưu điểm tay</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {m.status === 'scheduled' && (
              <button onClick={() => onStartMatch(m, p)} disabled={!ready} title={ready ? '' : 'Chờ trận trước trong lượt kết thúc'} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-bold text-white disabled:opacity-40">
                Bắt đầu trận
              </button>
            )}
            {m.status === 'live' && (
              <button onClick={() => act('endMatch', { matchId: m.id })} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-bold text-white">Kết thúc trận</button>
            )}
            {m.status === 'finished' && (
              <button onClick={() => act('reopenMatch', { matchId: m.id })} className="rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-bold text-white">Mở lại trận</button>
            )}
            {!m.toss && m.status !== 'scheduled' && (
              <button onClick={() => onOpenWizard(m, p)} className="rounded-lg bg-violet-100 px-3 py-1.5 text-sm font-bold text-violet-700">Ghi tung xu</button>
            )}
            {m.status !== 'scheduled' && (
              <button
                onClick={() => confirm('Đặt lại trận này?', 'Xóa điểm, giờ và kết quả tung xu của riêng trận này, về trạng thái chưa đấu.', async () => {
                  const s = await act('resetMatch', { matchId: m.id });
                  if (s) notify('Đã đặt lại trận này.');
                })}
                className="rounded-lg bg-red-100 px-3 py-1.5 text-sm font-bold text-red-700"
              >
                Đặt lại trận
              </button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

export function LiveScoreTab({ state, act, confirm, notify, now }: TabProps) {
  const [refMode, setRefMode] = useState<Record<number, boolean>>({ 1: false, 2: false });
  const [showEntry, setShowEntry] = useState(false);
  const [wizard, setWizard] = useState<WizardState | null>(null);

  const openWizard = (m: MatchState, p: PairingState) => {
    setWizard({
      matchId: m.id,
      pairingId: p.id,
      step: 1,
      winnerTeam: m.toss?.winnerTeam ?? null,
      choice: m.toss?.choice ?? null,
      serveTeam: m.toss?.serveTeam ?? null,
      firstServer: m.toss?.firstServer ?? '',
      firstReceiver: m.toss?.firstReceiver ?? '',
    });
  };

  // Bam "Bat dau tran" la hien luon wizard o buoc "Doi nao thang tung xu?"
  // (neu tran chua co ket qua tung xu).
  const startMatchAndWizard = async (m: MatchState, p: PairingState) => {
    const s = await act('startMatch', { matchId: m.id });
    if (!s) return;
    const updated = s.pairings.flatMap((pp) => pp.matches).find((x) => x.id === m.id);
    if (updated && !updated.toss) {
      openWizard(updated, p);
    } else {
      notify('Đã bắt đầu trận.');
    }
  };

  const wizardMatch = wizard ? state.pairings.flatMap((pp) => pp.matches).find((x) => x.id === wizard.matchId) ?? null : null;
  const wizardPairing = wizard ? state.pairings.find((pp) => pp.id === wizard.pairingId) ?? null : null;
  const wizardServeTeam =
    wizard?.serveTeam ??
    (wizard?.choice === 'serve' ? wizard?.winnerTeam : wizard?.winnerTeam != null && wizardPairing ? (wizard.winnerTeam === wizardPairing.team_a_id ? wizardPairing.team_b_id : wizardPairing.team_a_id) : null);
  const wizardRecvTeam =
    wizardServeTeam != null && wizardPairing
      ? wizardServeTeam === wizardPairing.team_a_id
        ? wizardPairing.team_b_id
        : wizardPairing.team_a_id
      : null;

  const finishWizard = async (firstReceiver: string) => {
    if (!wizard || !wizard.winnerTeam || !wizard.choice || !wizardServeTeam || !wizard.firstServer || !firstReceiver) return;
    const s = await act('setToss', {
      matchId: wizard.matchId,
      winnerTeam: wizard.winnerTeam,
      choice: wizard.choice,
      serveTeam: wizardServeTeam,
      firstServer: wizard.firstServer,
      firstReceiver,
    });
    if (s) {
      notify('Đã ghi kết quả tung xu.');
      setWizard(null);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <p className="text-sm text-slate-700">
          Trọng tài chính: <b>{state.meta.referee}</b>. Mỗi sân có 1 trọng tài: bấm <b>&quot;Tôi là trọng tài trận này&quot;</b> để mở khóa bấm điểm cho đúng sân đó. Tên người giao cầu được <b>bôi đen</b> theo luật giao cầu đôi — ghi tung xu để hiện người giao cầu.
        </p>
      </Card>

      <CourtCard
        court={1}
        state={state}
        act={act}
        confirm={confirm}
        notify={notify}
        now={now}
        isRef={!!refMode[1]}
        onToggleRef={() => setRefMode((r) => ({ ...r, 1: !r[1] }))}
        onStartMatch={startMatchAndWizard}
        onOpenWizard={openWizard}
      />
      <CourtCard
        court={2}
        state={state}
        act={act}
        confirm={confirm}
        notify={notify}
        now={now}
        isRef={!!refMode[2]}
        onToggleRef={() => setRefMode((r) => ({ ...r, 2: !r[2] }))}
        onStartMatch={startMatchAndWizard}
        onOpenWizard={openWizard}
      />

      {/* Nhap diem day du — thu gon sau nut "Mo nhap diem" */}
      <Card>
        <button onClick={() => setShowEntry(!showEntry)} className="flex w-full items-center justify-between text-left">
          <span className="text-lg font-extrabold text-[#2e1065]">Nhập điểm (đầy đủ 8 lượt đấu)</span>
          <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-bold text-violet-700">{showEntry ? 'Đóng ▲' : 'Mở nhập điểm ▾'}</span>
        </button>
        {showEntry && (
          <div className="mt-3 border-t border-violet-100 pt-3">
            <ScoringTab state={state} act={act} confirm={confirm} notify={notify} now={now} busy={false} />
          </div>
        )}
      </Card>

      {/* Wizard tung xu 4 buoc (tung xu that ngoai san, ghi ket qua vao web) */}
      {wizard && wizardMatch && wizardPairing && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <h3 className="text-lg font-black text-[#2e1065]">Ghi kết quả tung xu</h3>
            <p className="mt-1 text-sm text-slate-600">
              {wizardPairing.label} · {wizardPairing.id} · Trận {wizardMatch.match_no} — tung xu thật ngoài sân rồi ghi kết quả vào đây.
            </p>
            {wizard.step === 1 && (
              <div className="mt-4">
                <p className="mb-2 text-sm font-bold">Bước 1/4 — Đội nào thắng tung xu?</p>
                <div className="flex gap-2">
                  {[wizardPairing.team_a_id, wizardPairing.team_b_id].map((tid) =>
                    tid != null ? (
                      <button
                        key={tid}
                        onClick={() => setWizard({ ...wizard, winnerTeam: tid, step: 2 })}
                        className="flex-1 rounded-xl bg-[#5011a0] px-4 py-3 text-base font-black text-white"
                      >
                        {tid === wizardPairing.team_a_id ? wizardPairing.team_a_name : wizardPairing.team_b_name}
                      </button>
                    ) : null,
                  )}
                </div>
              </div>
            )}
            {wizard.step === 2 && (
              <div className="mt-4">
                <p className="mb-2 text-sm font-bold">Bước 2/4 — Đội thắng chọn gì?</p>
                <div className="flex gap-2">
                  <button onClick={() => setWizard({ ...wizard, choice: 'serve', serveTeam: wizard.winnerTeam, step: 3 })} className="flex-1 rounded-xl bg-[#5011a0] px-4 py-3 text-base font-black text-white">
                    Phát cầu trước
                  </button>
                  <button onClick={() => setWizard({ ...wizard, choice: 'court', serveTeam: wizard.winnerTeam === wizardPairing.team_a_id ? wizardPairing.team_b_id : wizardPairing.team_a_id, step: 3 })} className="flex-1 rounded-xl bg-violet-100 px-4 py-3 text-base font-black text-violet-700">
                    Chọn sân
                  </button>
                </div>
                <p className="mt-2 text-xs text-slate-500">Đội thua lấy phần còn lại (chọn sân thì đội thua phát cầu trước, và ngược lại).</p>
              </div>
            )}
            {wizard.step === 3 && wizardServeTeam != null && (
              <div className="mt-4">
                <p className="mb-2 text-sm font-bold">Bước 3/4 — Ai giao cầu đầu tiên?</p>
                <div className="flex gap-2">
                  {pairMemberNames(state, wizardPairing, wizardMatch.match_no, wizardServeTeam).map((n) =>
                    n ? (
                      <button key={n} onClick={() => setWizard({ ...wizard, firstServer: n, step: 4 })} className="flex-1 rounded-xl bg-[#5011a0] px-4 py-3 text-base font-black text-white">
                        {n}
                      </button>
                    ) : null,
                  )}
                </div>
              </div>
            )}
            {wizard.step === 4 && wizardRecvTeam != null && (
              <div className="mt-4">
                <p className="mb-2 text-sm font-bold">Bước 4/4 — Ai nhận cầu đầu tiên?</p>
                <div className="flex gap-2">
                  {pairMemberNames(state, wizardPairing, wizardMatch.match_no, wizardRecvTeam).map((n) =>
                    n ? (
                      <button key={n} onClick={() => finishWizard(n)} className="flex-1 rounded-xl bg-[#5011a0] px-4 py-3 text-base font-black text-white">
                        {n}
                      </button>
                    ) : null,
                  )}
                </div>
              </div>
            )}
            <div className="mt-4 flex gap-2">
              {wizard.step > 1 && (
                <button onClick={() => setWizard({ ...wizard, step: (wizard.step - 1) as 1 | 2 | 3 })} className="flex-1 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-700">
                  Quay lại
                </button>
              )}
              <button onClick={() => setWizard(null)} className="flex-1 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-700">
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------- Tab Nhap diem ----------------
function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function MatchScorer({ m, p, act, confirm, notify, now }: { m: MatchState; p: PairingState; act: TabProps['act']; confirm: TabProps['confirm']; notify: TabProps['notify']; now: number }) {
  // O nhap tay hien diem RIENG cua tran (tran 4: diem tran 4, cham 21
  // thang tran; tran 1-3: bang diem hien thi). He thong van nhan ca tong
  // diem o tran 4 neu trong tai nhap tong.
  const [inA, setInA] = useState(m.own_a == null ? '' : String(m.own_a));
  const [inB, setInB] = useState(m.own_b == null ? '' : String(m.own_b));
  const [editing, setEditing] = useState(false);
  const [startT, setStartT] = useState(toLocalInput(m.started_at));
  const [endT, setEndT] = useState(toLocalInput(m.ended_at));
  const focusRef = useRef(false);
  useEffect(() => {
    if (focusRef.current) return;
    setInA(m.own_a == null ? '' : String(m.own_a));
    setInB(m.own_b == null ? '' : String(m.own_b));
    setStartT(toLocalInput(m.started_at));
    setEndT(toLocalInput(m.ended_at));
  }, [m.own_a, m.own_b, m.started_at, m.ended_at]);
  const elapsed = m.status === 'live' && m.started_at ? Math.floor((now - new Date(m.started_at).getTime()) / 1000) : null;
  const saveScore = async () => {
    if (inA === '' && inB === '') {
      confirm('Xóa trắng điểm trận này?', 'Trận sẽ về trạng thái chưa đấu, không điểm, không giờ.', async () => {
        const s = await act('setContentScore', { matchId: m.id, scoreA: null, scoreB: null });
        if (s) notify('Đã xóa điểm trận này.');
      });
      return;
    }
    const a = Number(inA);
    const b = Number(inB);
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) {
      notify('Điểm phải là số nguyên không âm.', true);
      return;
    }
    const s = await act('setContentScore', { matchId: m.id, scoreA: a, scoreB: b });
    if (s) notify('Đã lưu điểm.');
  };
  const saveTimes = async () => {
    const s = await act('setMatchTimes', {
      matchId: m.id,
      startedAt: startT ? new Date(startT).toISOString() : null,
      endedAt: endT ? new Date(endT).toISOString() : null,
    });
    if (s) {
      notify('Đã lưu giờ trận đấu.');
      setEditing(false);
    }
  };
  return (
    <div className="rounded-xl border border-violet-100 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-bold text-[#2e1065]">Trận {m.match_no} · Sân {m.court}</span>
        <StatusBadge status={m.status} />
        <span className="ml-auto text-sm font-semibold text-slate-600">
          {m.status === 'live' && elapsed != null ? `Đồng hồ: ${fmtClock(elapsed)}` : m.duration_seconds != null ? `Thời lượng: ${fmtClock(m.duration_seconds)}` : `Dự kiến ${fmtTimeVN(m.projected_start)}`}
        </span>
      </div>
      <p className="mt-1 text-sm">{m.pair_a ?? 'Chưa xếp đội'} vs {m.pair_b ?? 'Chưa xếp đội'}</p>
      {m.match_no === 4 && <p className="text-xs text-slate-500">Trận 4 chạm 21 là thắng trận. Đội nào chạm 80 tổng trước thì thắng lượt.</p>}
      <div className="mt-2 flex items-center gap-2">
        <button onClick={() => act('tapScore', { matchId: m.id, side: 'a', delta: 1 })} className="h-11 flex-1 rounded-xl bg-[#5011a0] text-lg font-black text-white">+1</button>
        <span className="w-28 text-center text-2xl font-black text-[#2e1065]"><ScoreLine m={m} /></span>
        <button onClick={() => act('tapScore', { matchId: m.id, side: 'b', delta: 1 })} className="h-11 flex-1 rounded-xl bg-[#5011a0] text-lg font-black text-white">+1</button>
      </div>
      {m.match_no === 4 && m.score_a != null && m.score_b != null && (
        <div className="mt-2 rounded-xl bg-violet-50 px-3 py-2 text-center">
          <span className="text-base font-extrabold text-[#2e1065]">Tổng điểm: {m.score_a} – {m.score_b}</span>
          <span className="ml-2 text-xs font-semibold text-slate-500">(điểm gốc {m.carried_a}–{m.carried_b})</span>
        </div>
      )}
      <div className="mt-1 flex items-center gap-2">
        <button onClick={() => act('tapScore', { matchId: m.id, side: 'a', delta: -1 })} className="h-9 flex-1 rounded-xl bg-violet-100 text-sm font-bold text-violet-700">−1 bên trái</button>
        <button onClick={() => act('undoLastPoint', { matchId: m.id })} className="h-9 flex-1 rounded-xl bg-violet-100 text-sm font-bold text-violet-700">Hoàn tác điểm</button>
        <button onClick={() => act('tapScore', { matchId: m.id, side: 'b', delta: -1 })} className="h-9 flex-1 rounded-xl bg-violet-100 text-sm font-bold text-violet-700">−1 bên phải</button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input value={inA} onChange={(e) => setInA(e.target.value)} onFocus={() => { focusRef.current = true; }} onBlur={() => { focusRef.current = false; }} inputMode="numeric" placeholder="Điểm trái" className="w-24 rounded-lg border border-violet-300 px-2 py-1.5 text-sm" />
        <span className="font-bold">–</span>
        <input value={inB} onChange={(e) => setInB(e.target.value)} onFocus={() => { focusRef.current = true; }} onBlur={() => { focusRef.current = false; }} inputMode="numeric" placeholder="Điểm phải" className="w-24 rounded-lg border border-violet-300 px-2 py-1.5 text-sm" />
        <button onClick={saveScore} className="rounded-lg bg-[#5011a0] px-3 py-1.5 text-sm font-bold text-white">Lưu điểm tay</button>
        {m.status === 'scheduled' && <button onClick={() => act('startMatch', { matchId: m.id })} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-bold text-white">Bắt đầu trận</button>}
        {m.status === 'live' && <button onClick={() => act('endMatch', { matchId: m.id })} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-bold text-white">Kết thúc trận</button>}
        {m.status === 'finished' && (
          <button onClick={() => act('reopenMatch', { matchId: m.id })} className="rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-bold text-white">Mở lại trận</button>
        )}
      </div>
      {m.match_no === 4 && <p className="mt-1 text-xs text-slate-500">Nhập điểm riêng trận 4 (chạm 21 thang trận) hoặc tổng điểm — hệ thống tự nhận biết.</p>}
      <div className="mt-2 text-sm">
        <button onClick={() => setEditing(!editing)} className="font-semibold text-violet-700 underline">Sửa giờ bắt đầu / kết thúc</button>
        {editing && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <label className="text-xs">Bắt đầu <input type="datetime-local" value={startT} onChange={(e) => setStartT(e.target.value)} className="rounded-lg border border-violet-300 px-2 py-1" /></label>
            <label className="text-xs">Kết thúc <input type="datetime-local" value={endT} onChange={(e) => setEndT(e.target.value)} className="rounded-lg border border-violet-300 px-2 py-1" /></label>
            <button onClick={saveTimes} className="rounded-lg bg-[#5011a0] px-3 py-1.5 text-xs font-bold text-white">Lưu giờ</button>
          </div>
        )}
        <button
          onClick={() => confirm('Đặt lại trận này?', 'Xóa điểm, giờ bắt đầu/kết thúc và thời lượng của riêng trận này, về trạng thái chưa đấu.', async () => {
            const s = await act('resetMatch', { matchId: m.id });
            if (s) notify('Đã đặt lại trận này.');
          })}
          className="ml-3 font-semibold text-red-600 underline"
        >
          Đặt lại trận này
        </button>
      </div>
    </div>
  );
}

export function ScoringTab({ state, act, confirm, notify, now }: TabProps) {
  return (
    <div className="space-y-4">
      <Card>
        <p className="text-sm text-slate-700">
          Trọng tài chính: <b>{state.meta.referee}</b>. Bấm +1 để tính điểm, −1 hoặc Hoàn tác để sửa điểm bấm nhầm. Đồng hồ chạy từ lúc bắt đầu trận tới khi kết thúc (15 phút chỉ là tham chiếu).
        </p>
      </Card>
      {state.pairings.map((p) => (
        <Card key={p.id} className={isTieFinished(p) ? 'border-amber-300' : ''}>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-extrabold text-[#2e1065]">{p.label} · {p.id}</h3>
            {isTieFinished(p) && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">Đã đấu xong</span>}
          </div>
          <p className="mt-1 text-sm font-bold">{p.team_a_name ?? 'Chưa xếp đội'} vs {p.team_b_name ?? 'Chưa xếp đội'}</p>
          <TieWinnerBanner p={p} />
          <div className="mt-3 space-y-3">
            {p.matches.map((m) => (
              <MatchScorer key={m.id} m={m} p={p} act={act} confirm={confirm} notify={notify} now={now} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-violet-100 pt-3 text-sm">
            <span className="font-semibold">Đội thắng lượt:</span>
            <select
              value={p.winner_team_id ? String(p.winner_team_id) : ''}
              onChange={async (e) => {
                const v = e.target.value;
                const s = await act('setPairingWinner', { pairingId: p.id, teamId: v === '' ? null : Number(v) });
                if (s) notify(v === '' ? 'Đã xóa đội thắng lượt (chạy lại theo trận 4).' : `Đội thắng lượt: Đội ${v}.`);
              }}
              className="rounded-lg border border-violet-300 px-2 py-1"
            >
              <option value="">— Tự tính theo trận 4 —</option>
              {p.team_a_id && <option value={p.team_a_id}>{p.team_a_name}</option>}
              {p.team_b_id && <option value={p.team_b_id}>{p.team_b_name}</option>}
            </select>
            <button
              onClick={() => confirm('Đặt lại cả lượt?', `Xóa điểm của cả 4 trận trong lượt ${p.id} và đội thắng lượt.`, async () => {
                const s = await act('resetPairing', { pairingId: p.id });
                if (s) notify(`Đã đặt lại lượt ${p.id}.`);
              })}
              className="rounded-lg bg-red-100 px-3 py-1.5 text-xs font-bold text-red-700"
            >
              Đặt lại cả lượt
            </button>
          </div>
        </Card>
      ))}
    </div>
  );
}

// ---------------- Tab Xep hang ----------------
export function StandingsTab({ state }: TabProps) {
  const branches: { id: 'N1' | 'N2'; label: string }[] = [
    { id: 'N1', label: 'Nhánh 1' },
    { id: 'N2', label: 'Nhánh 2' },
  ];
  // Doi vao vong nao sau vong nhanh (theo hang trong nhanh).
  const dest = (branch: 'N1' | 'N2', rank: number): string => {
    if (branch === 'N1') return rank === 1 ? 'Bán kết 1' : rank === 2 ? 'Bán kết 2' : 'Play-off';
    return rank === 1 ? 'Bán kết 2' : 'Play-off';
  };
  const standingTable = (rows: { team_id: number; team_name: string; played: number; won: number; lost: number; points_for: number; points_against: number; diff: number }[], branch?: 'N1' | 'N2') => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-sm">
        <thead>
          <tr className="text-left text-slate-500">
            <th className="py-1">Hạng</th>
            <th>Đội</th>
            <th className="text-center">Đấu</th>
            <th className="text-center">Thắng</th>
            <th className="text-center">Thua</th>
            <th className="text-center">Điểm ghi</th>
            <th className="text-center">Điểm thua</th>
            <th className="text-center">Điểm</th>
            {branch && <th className="text-center">Vào vòng</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.team_id} className="border-t border-violet-50">
              <td className="py-2 font-black text-[#2e1065]">{i + 1}</td>
              <td className="font-bold">{r.team_name}</td>
              <td className="text-center">{r.played}</td>
              <td className="text-center font-bold text-emerald-700">{r.won}</td>
              <td className="text-center">{r.lost}</td>
              <td className="text-center">{r.points_for}</td>
              <td className="text-center">{r.points_against}</td>
              <td className="text-center font-bold">{r.diff > 0 ? `+${r.diff}` : r.diff}</td>
              {branch && <td className="text-center font-bold text-violet-700">{dest(branch, i + 1)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return (
    <div className="space-y-4">
      <HonorsSection state={state} />
      {/* Ket qua vong nhanh: xep hang tung nhanh sau vong loai + ket qua
          tung luot (nhan nhanh co dinh theo ma luot, diem tinh du tung doi). */}
      <Card>
        <SectionTitle>Kết quả vòng nhánh</SectionTitle>
        {branches.map((b) => {
          const rows = state.standings.filter((s) => s.branch === b.id);
          const ties = state.pairings.filter((p) => p.branch === b.id);
          return (
            <div key={b.id} className="mb-4 last:mb-0">
              <h3 className="mb-2 font-extrabold text-[#2e1065]">{b.label}</h3>
              {rows.length === 0 && <p className="text-sm text-slate-500">Chưa xếp nhánh.</p>}
              {rows.length > 0 && standingTable(rows, b.id)}
              <div className="mt-2 space-y-1 text-sm">
                {ties.map((p) => {
                  const m4 = p.matches.find((m) => m.match_no === 4);
                  const done = m4?.status === 'finished' && m4.score_a != null && m4.score_b != null;
                  return (
                    <p key={p.id}>
                      <b>{p.id}</b>: {p.team_a_name ?? '—'} vs {p.team_b_name ?? '—'} —{' '}
                      {done ? (
                        <>
                          tổng {m4.score_a}–{m4.score_b} · Thắng: <b>{p.winner_team_id === p.team_a_id ? p.team_a_name : p.team_b_name}</b>
                        </>
                      ) : (
                        'chưa đấu xong'
                      )}
                    </p>
                  );
                })}
              </div>
            </div>
          );
        })}
        <p className="mt-2 text-xs text-slate-500">
          Xếp theo: điểm (+1 thắng lượt / −1 thua lượt) → tổng điểm ghi. Nhất Nhánh 1 vào bán kết 1, nhì vào bán kết 2, ba vào play-off; nhất Nhánh 2 vào bán kết 2, nhì vào play-off.
        </p>
      </Card>
      {/* Bang tong toan giai (moi luot da danh, ke ca PO/BK/CK) */}
      <Card>
        <SectionTitle>Bảng tổng toàn giải</SectionTitle>
        {state.overall_standings.every((r) => r.played === 0) ? (
          <p className="text-sm text-slate-500">Chưa có lượt đấu nào kết thúc.</p>
        ) : (
          standingTable(state.overall_standings)
        )}
        <p className="mt-2 text-xs text-slate-500">Xếp theo: điểm (+1 thắng lượt / −1 thua lượt) → tổng điểm ghi, tính trên mọi lượt đã đấu (vòng nhánh, play-off, bán kết, chung kết).</p>
      </Card>
    </div>
  );
}

// ---------------- So do xuong ca ----------------
function PairingCard({ p, highlight = false }: { p: PairingState; highlight?: boolean }) {
  const played = p.matches.filter((m) => m.status !== 'scheduled').length;
  // "Da xong" chi khi tran 4 ket thuc that — dung winner_team_id tho se
  // ghi "Da xong" cho cap duoc chot tay truoc gio (chua danh).
  const status = p.matches.some((m) => m.status === 'live') ? 'Đang đấu' : isTieFinished(p) ? 'Đã xong' : played > 0 ? 'Đang đấu' : 'Chưa đấu';
  const scoreText = p.matches
    .map((m) => {
      if (m.score_a == null || m.score_b == null) return '–';
      // Tran 4 hien diem RIENG (nhu cac tran khac), khong hien tong diem
      // (tong da co o bang nhap diem / lich thi dau).
      if (m.match_no === 4) return `${m.own_a ?? 0}-${m.own_b ?? 0}`;
      return `${m.score_a}-${m.score_b}`;
    })
    .join(' · ');
  return (
    <div className={`w-[210px] shrink-0 rounded-2xl border-2 bg-white p-3 shadow-sm ${highlight ? 'border-amber-400 bg-amber-50' : 'border-violet-200'}`}>
      <p className={`text-xs font-black uppercase tracking-wide ${highlight ? 'text-amber-700' : 'text-violet-700'}`}>{p.label}</p>
      <div className="mt-2 space-y-1 text-sm">
        {[['a', p.team_a_id, p.team_a_name], ['b', p.team_b_id, p.team_b_name]].map(([side, id, name]) => {
          const isWinner = p.winner_team_id != null && id === p.winner_team_id;
          return (
            <div key={side as string} className={`flex items-center justify-between gap-1 rounded-lg px-2 py-1 ${isWinner ? 'bg-amber-100 font-black text-amber-800' : 'bg-violet-50'}`}>
              <span className="truncate">{(name as string | null) ?? 'Chưa xếp đội'}</span>
              {isWinner && <span className="shrink-0 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-black text-white">THẮNG</span>}
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-slate-500">{scoreText}</p>
      <p className="text-xs font-bold text-slate-500">{status}</p>
    </div>
  );
}

function Arrow() {
  return (
    <div className="flex w-8 shrink-0 items-center justify-center" aria-hidden="true">
      <span className="text-xl font-black text-violet-400">→</span>
    </div>
  );
}

export function BracketTab({ state }: TabProps) {
  const byId = new Map(state.pairings.map((p) => [p.id, p]));
  const ck = byId.get('CK-01');
  // Chi vinh danh vo dich khi chung ket that su da danh xong (tran 4 ket
  // thuc) — trong tai chot tay doi thang truoc gio thi chua tinh.
  const champion = ck && isTieFinished(ck) ? ck.winner_team_id : undefined;
  const n1 = state.standings.filter((s) => s.branch === 'N1');
  const n2 = state.standings.filter((s) => s.branch === 'N2');
  const dest = (branch: 'N1' | 'N2', rank: number): string => {
    if (branch === 'N1') return rank === 1 ? '→ Bán kết 1' : rank === 2 ? '→ Bán kết 2' : '→ Play-off';
    return rank === 1 ? '→ Bán kết 2' : '→ Play-off';
  };
  const col = (title: string, children: React.ReactNode) => (
    <div className="flex w-[226px] shrink-0 flex-col items-center gap-3">
      <p className="text-center text-sm font-black uppercase tracking-wide text-[#2e1065]">{title}</p>
      {children}
    </div>
  );
  return (
    <div className="space-y-4">
      {champion && (
        <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-50 to-yellow-50 p-4 text-center">
          <p className="text-sm font-bold text-amber-700">VÔ ĐỊCH GIẢI NỘI BỘ LẦN 2 NĂM 2026</p>
          <p className="text-2xl font-black text-amber-800">Đội {champion}</p>
        </div>
      )}
      <Card>
        <SectionTitle>Sơ đồ thi đấu</SectionTitle>
        <p className="mb-3 text-sm text-slate-600">
          Sơ đồ đi từ trái qua phải: vòng nhánh ở cột trái nhất, rồi play-off, bán kết, chung kết ở cột phải nhất. Đội thắng đi tiếp theo mũi tên vào vòng sau. Kéo ngang để xem hết sơ đồ trên điện thoại.
        </p>
        <div className="overflow-x-auto pb-2">
          <div className="relative min-w-[1000px]">
            {/* Xuong song ngang */}
            <div className="pointer-events-none absolute left-0 right-0 top-1/2 hidden h-0.5 bg-violet-200 md:block" aria-hidden="true" />
            <div className="relative flex items-center gap-0">
              {col('Vòng nhánh', <>
                <p className="text-xs font-bold text-violet-500">Nhánh 1 · 3 đội vòng tròn</p>
                {['N1-01', 'N1-02', 'N1-03'].map((id) => byId.get(id) && <PairingCard key={id} p={byId.get(id)!} />)}
                <p className="pt-2 text-xs font-bold text-violet-500">Nhánh 2 · 2 đội</p>
                {byId.get('N2-01') && <PairingCard p={byId.get('N2-01')!} />}
              </>)}
              <Arrow />
              {col('Play-off', <>
                {byId.get('PO-01') && <PairingCard p={byId.get('PO-01')!} />}
                <div className="w-[210px] shrink-0 rounded-2xl border border-violet-200 bg-violet-50 p-3 text-xs">
                  <p className="mb-1 font-black text-[#2e1065]">Xếp hạng nhánh</p>
                  {n1.map((r, i) => (
                    <p key={r.team_id} className="flex justify-between py-0.5"><span>#{i + 1} {r.team_name} ({r.won} thắng)</span><span className="font-bold text-violet-700">{dest('N1', i + 1)}</span></p>
                  ))}
                  {n2.map((r, i) => (
                    <p key={r.team_id} className="flex justify-between py-0.5"><span>#{i + 1} {r.team_name} ({r.won} thắng)</span><span className="font-bold text-violet-700">{dest('N2', i + 1)}</span></p>
                  ))}
                  {(n1.length === 0 && n2.length === 0) && <p className="text-slate-500">Chưa xếp nhánh.</p>}
                </div>
              </>)}
              <Arrow />
              {col('Bán kết', <>
                {byId.get('BK-01') && <PairingCard p={byId.get('BK-01')!} />}
                {byId.get('BK-02') && <PairingCard p={byId.get('BK-02')!} />}
              </>)}
              <Arrow />
              {col('Chung kết', <>{ck && <PairingCard p={ck} highlight />}</>)}
            </div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          {state.pairings.map((p) => (
            <div key={p.id} className="flex items-center justify-between rounded-xl bg-violet-50 px-3 py-2">
              <span className="font-bold text-[#2e1065]">{p.label} · {p.id}</span>
              <span>{p.team_a_name ?? 'Chưa xếp đội'} vs {p.team_b_name ?? 'Chưa xếp đội'}</span>
              <span className="font-bold text-amber-700">
                {isTieFinished(p) && p.winner_team_id ? `Thắng: Đội ${p.winner_team_id}` : isTieFinished(p) ? 'Đã xong' : 'Chưa đấu'}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ---------------- Tab Dieu le ----------------
export function RulesTab() {
  return (
    <div className="space-y-4">
      <Card>
        <SectionTitle>Điều lệ giải đấu</SectionTitle>
        <div className="space-y-3 text-sm leading-relaxed text-slate-700">
          <section>
            <h3 className="font-extrabold text-[#2e1065]">1. Thể thức</h3>
            <p>Giải nội bộ Phúc Long Badminton lần 2 năm 2026 thi đấu theo thể thức Cuộc Đua 80 Điểm. 5 đội, mỗi đội 4 vận động viên (1 A, 1 B1, 1 B2, 1 Nữ). Chia 2 nhánh: Nhánh 1 có 3 đội đánh vòng tròn (3 lượt), Nhánh 2 có 2 đội (1 lượt). Sau vòng nhánh: play-off (hạng 3 Nhánh 1 gặp hạng 2 Nhánh 2), 2 bán kết và chung kết. Tổng cộng 8 lượt đấu, 32 trận.</p>
          </section>
          <section>
            <h3 className="font-extrabold text-[#2e1065]">2. Cách tính điểm từng lượt</h3>
            <p>Mỗi lượt đấu có 4 trận đôi: trận 1 cặp (B1+B2) đấu với cặp (B1+B2), trận 2 cặp (A+Nữ) đấu với cặp (A+Nữ), trận 3 cặp (B1+Nữ) đấu với cặp (B1+Nữ), trận 4 cặp (A+B2) đấu với cặp (A+B2) (Đua 80). Cả 4 trận đều đánh chạm 21 là thắng trận, không cần cách 2 — trận 4 cũng đánh đến chạm 21 như vòng loại. Đội thắng LƯỢT (chung cuộc) thì tính theo tổng điểm: tổng điểm = điểm 3 trận đầu + điểm trận 4; đội nào chạm 80 tổng điểm trước thì thắng chung cuộc và được +1 điểm cho vòng nhánh (đội thua −1 điểm) — kể cả khi tổng điểm cuối của đội thắng thấp hơn (ví dụ trận 4 thua 16–21 nhưng đã chạm 80 trước thì vẫn thắng lượt và được +1 điểm). Nếu trận 4 kết thúc mà chưa đội nào chạm 80 tổng thì đội có tổng điểm cao hơn thắng lượt và được +1 điểm. Vòng play-off, bán kết và chung kết vẫn đánh đủ 4 trận như vòng nhánh.</p>
          </section>
          <section>
            <h3 className="font-extrabold text-[#2e1065]">3. Xếp hạng nhánh</h3>
            <p>Xếp theo điểm (+1 mỗi lượt thắng, −1 mỗi lượt thua), rồi tổng điểm ghi (điểm kiếm được). Nhất Nhánh 1 vào bán kết 1, nhì Nhánh 1 vào bán kết 2, ba Nhánh 1 vào play-off; nhất Nhánh 2 vào bán kết 2, nhì Nhánh 2 vào play-off. Thắng play-off vào bán kết 1.</p>
          </section>
          <section>
            <h3 className="font-extrabold text-[#2e1065]">4. Bốc thăm</h3>
            <p>5 nữ bốc thăm trực tiếp trên web: vòng A, rồi B1, rồi B2 — tổng 15 lượt, bốc ngẫu nhiên. Bốc lại được 1 lượt (đổi với lượt sau cùng vòng, trừ lượt cuối vòng; cả giải chỉ dùng 1 lần). Đổi chỗ được 2 vận động viên cùng vị trí giữa 2 đội. Sau khi bốc thăm xong, bấm &quot;Chia Nhánh&quot; để xếp 3 đội vào Nhánh 1 và 2 đội vào Nhánh 2 (bấm 1 lần là khóa lại, chỉ mở ra khi đặt lại bốc thăm; vẫn chỉnh tay từng đội nếu muốn). Ban tổ chức có thể đặt lại toàn bộ bốc thăm để bốc thử trước giờ bốc chính thức.</p>
          </section>
          <section>
            <h3 className="font-extrabold text-[#2e1065]">5. Đồng hồ và lịch đấu</h3>
            <p>Đồng hồ đếm lên từ lúc bắt đầu trận tới khi kết thúc và ghi thời lượng thật (15 phút chỉ là tham chiếu, không tự kết thúc). Giờ trong lịch thi đấu chỉ là dự kiến — trận có thể nhanh hoặc chậm hơn. Chỉ khi trận đầu tiên bắt đầu thì giờ mới chính xác: giờ bắt đầu thực tế đó làm mốc chuẩn, và giờ bắt đầu/kết thúc thực tế của từng trận được ghi vào số liệu; các trận sau dời theo giờ kết thúc thật (trận nhanh thì lịch kéo sớm lại, trận chậm thì đẩy lùi). Lịch đấu bắt đầu từ Lượt 1, mỗi lượt đánh lần lượt Trận 1 (B1+B2) → Trận 2 (A+Nữ) → Trận 3 (B1+Nữ) → Trận 4 (A+B2); Sân 1 đánh Nhánh 1, Sân 2 đánh Nhánh 2, Nhánh 2 xong lúc 09:30 thì Sân 2 phụ đánh Nhánh 1 luôn để 2 sân chạy liên tục đến chung kết; vòng nhánh kết thúc 11:00, không nghỉ trưa — lịch chạy xuyên suốt: play-off đánh ngay lúc 11:15, bán kết 12:30, chung kết 14:25–15:35.</p>
          </section>
          <section>
            <h3 className="font-extrabold text-[#2e1065]">6. Sửa sai trong lúc đấu</h3>
            <p>Trọng tài sửa ngay trên web: bấm −1 hoặc hoàn tác điểm vừa bấm, nhập điểm tay, mở lại trận đã kết thúc nhầm (giữ nguyên điểm), sửa giờ bắt đầu/kết thúc bằng tay, đặt lại 1 trận hoặc cả lượt, đổi hoặc xóa đội thắng lượt. Mọi thao tác xóa đều hỏi xác nhận trước.</p>
          </section>
          <section>
            <h3 className="font-extrabold text-[#2e1065]">7. Giải thưởng</h3>
            <p>Giải Nhất: Cúp + huy chương + phong bì dưới 1 tỷ — đội vô địch chung kết. Giải Nhì: Huy chương + phong bì dưới 500 triệu — đội thua chung kết. Đồng Giải Ba: Huy chương + phong bì dưới 200 triệu — 2 đội thua bán kết (đồng giải Ba, không đá tranh hạng 3). Giải Khuyến khích: Huy chương + 10 cốc bia — đội thua play-off (hạng 5). Từ play-off trở đi thua là bị loại.</p>
          </section>
        </div>
      </Card>
    </div>
  );
}

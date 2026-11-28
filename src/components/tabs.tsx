// Cac tab cua web giai dau.
'use client';

import { useEffect, useRef, useState } from 'react';
import {
  CLUB,
  TOURNAMENT,
  POSITION_LABEL,
  POSITIONS,
  computePrizes,
  fmtClock,
  fmtTimeVN,
  type FullState,
  type MatchState,
  type PairingState,
  type Player,
  type Position,
  type PrizeWinner,
} from '@/lib/tournament';
import { LOGO_DATA_URI } from '@/lib/logo';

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
      <p className="text-xs font-black uppercase tracking-widest text-amber-700">🏆 Đội thắng cặp</p>
      <p className="mt-1 text-2xl font-black leading-tight text-amber-800">{winnerName ?? `Đội ${p.winner_team_id}`}</p>
      <p className="text-sm font-bold text-slate-600">thắng {loserName ?? '—'}</p>
      <p className="mt-2 text-sm font-bold text-[#2e1065]">Điểm các trận: {scoreLine}</p>
      <p className="text-sm text-slate-700">
        Tổng điểm {totalA}–{totalB} · {reason}
      </p>
    </div>
  );
}

// The 1 doi duoc vinh danh (ten + 4 thanh vien) trong muc Vinh danh.
function HonoredTeam({ w, state }: { w: PrizeWinner; state: FullState }) {
  const team = state.teams.find((t) => t.id === w.teamId);
  return (
    <div>
      <p className="text-lg font-black leading-tight text-[#2e1065]">{w.teamName}</p>
      {team && (
        <div className="mt-1 flex flex-wrap justify-center gap-1">
          {POSITIONS.map((pos) => {
            const m = team.members.find((x) => x.position === pos);
            return (
              <span key={pos} className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-700">
                {POSITION_LABEL[pos]}: {m ? m.name : '—'}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Muc VINH DANH — hien o Tong quan va Gioi thieu. Cac giai xuat hien dan
// ngay khi duoc xac dinh (Khuyen khich sau play-off, Giai Ba sau ban ket,
// Nhat/Nhi sau chung ket); khi chung ket xong thi hien du bo cuc + dong
// "Giai dau da ket thuc". Giai chua xac dinh hien mo "Chua xac dinh".
export function HonorsSection({ state }: { state: FullState }) {
  const prizes = computePrizes(state);
  if (!prizes.anyDecided) return null;
  const slot = (icon: string, label: string, sub: string, w: PrizeWinner | null, big = false) => (
    <div className={`rounded-2xl border-2 p-4 text-center ${w ? 'border-amber-300 bg-gradient-to-b from-amber-50 to-white shadow-sm' : 'border-dashed border-slate-300 bg-slate-50'}`}>
      <p className="text-2xl">{icon}</p>
      <p className={`mt-1 font-black ${big ? 'text-base' : 'text-sm'} text-amber-800`}>{label}</p>
      <p className="text-xs text-slate-500">{sub}</p>
      <div className="mt-2">
        {w ? <HonoredTeam w={w} state={state} /> : <p className="py-2 text-sm font-bold text-slate-400">Chưa xác định</p>}
      </div>
    </div>
  );
  return (
    <Card className="border-amber-300 bg-gradient-to-b from-amber-50/60 to-white">
      <SectionTitle>{prizes.allDecided ? '🏆 Giải đấu đã kết thúc — Vinh danh các đội đoạt giải' : '🏆 Vinh danh — các giải đã xác định'}</SectionTitle>
      {prizes.champion && (
        <div className="mb-3 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-100 via-yellow-50 to-amber-100 p-4 text-center">
          <p className="text-xs font-black uppercase tracking-widest text-amber-700">🏆 Vô địch giải nội bộ lần 2 năm 2026</p>
          <div className="mt-1">
            <HonoredTeam w={prizes.champion} state={state} />
          </div>
        </div>
      )}
      {/* Thu tu giai: Nhat > Nhi > dong Giai Ba > Khuyen khich (cuoi cung). */}
      {slot('🥈', 'Giải Nhì Đồng Đội', 'Đội thua chung kết', prizes.runnerUp)}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {slot('🥉', 'Giải Ba Đồng Đội', 'Đội thua bán kết 1', prizes.third.bk1)}
        {slot('🥉', 'Giải Ba Đồng Đội', 'Đội thua bán kết 2', prizes.third.bk2)}
      </div>
      <div className="mt-3">{slot('🎖️', 'Giải Khuyến khích', 'Đội thua play-off · Hạng 5', prizes.fifth)}</div>
      {!prizes.allDecided && <p className="mt-3 text-center text-xs text-slate-500">Các giải còn lại sẽ xuất hiện tại đây ngay khi trận đấu loại trực tiếp tương ứng kết thúc.</p>}
    </Card>
  );
}

// ---------------- Tab Gioi thieu ----------------
export function IntroTab({ state }: TabProps) {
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
          <div className="rounded-xl bg-violet-50 p-3"><p className="font-bold text-[#2e1065]">{TOURNAMENT.pairings} cặp đấu</p><p className="text-slate-600">{TOURNAMENT.totalMatches} trận · {TOURNAMENT.courts} sân</p></div>
          <div className="rounded-xl bg-violet-50 p-3"><p className="font-bold text-[#2e1065]">{TOURNAMENT.dateLabel}</p><p className="text-slate-600">Bắt đầu {TOURNAMENT.startLabel} · Trọng tài {TOURNAMENT.referee}</p></div>
          <div className="rounded-xl bg-violet-50 p-3"><p className="font-bold text-[#2e1065]">Bốc thăm: {drawn}/15 lượt</p><p className="text-slate-600">{state.draw_status.done ? 'Đã bốc xong' : 'Chưa bốc xong'}</p></div>
          <div className="rounded-xl bg-violet-50 p-3"><p className="font-bold text-[#2e1065]">Đã đấu: {finished}/{TOURNAMENT.totalMatches} trận</p><p className="text-slate-600">Dự kiến kết thúc {TOURNAMENT.expectedFinish}</p></div>
        </div>
      </Card>

      <HonorsSection state={state} />
    </div>
  );
}

// ---------------- Tab Tong quan ----------------
export function OverviewTab({ state }: TabProps) {
  return (
    <div className="space-y-4">
      <HonorsSection state={state} />
      <Card>
        <SectionTitle>Tổng quan giải đấu</SectionTitle>
        <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <div className="rounded-xl bg-violet-50 p-3 text-center"><p className="text-xl font-black text-[#2e1065]">{state.teams.length}</p><p className="text-slate-600">Đội</p></div>
          <div className="rounded-xl bg-violet-50 p-3 text-center"><p className="text-xl font-black text-[#2e1065]">{state.players.length}</p><p className="text-slate-600">Vận động viên</p></div>
          <div className="rounded-xl bg-violet-50 p-3 text-center"><p className="text-xl font-black text-[#2e1065]">{state.pairings.length}</p><p className="text-slate-600">Cặp đấu</p></div>
          <div className="rounded-xl bg-violet-50 p-3 text-center"><p className="text-xl font-black text-[#2e1065]">{TOURNAMENT.totalMatches}</p><p className="text-slate-600">Trận đấu</p></div>
        </div>
        <p className="mt-3 text-sm text-slate-700">
          Ngày thi đấu: <b>{TOURNAMENT.dateLabel}</b> · Bắt đầu <b>{TOURNAMENT.startLabel}</b> · Trọng tài chính <b>{TOURNAMENT.referee}</b> · Thi đấu trên <b>{TOURNAMENT.courts} sân</b> · Dự kiến kết thúc <b>{TOURNAMENT.expectedFinish}</b>.
        </p>
      </Card>
      <Card>
        <SectionTitle>Giải thưởng</SectionTitle>
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2"><span className="text-lg">🏆</span><span><b>Vô Địch Đồng Đội (Giải Nhất)</b> — đội vô địch chung kết</span></div>
          <div className="flex items-center gap-2 rounded-xl bg-violet-50 px-3 py-2"><span className="text-lg">🥈</span><span><b>Giải Nhì Đồng Đội</b> — đội thua chung kết</span></div>
          <div className="flex items-center gap-2 rounded-xl bg-violet-50 px-3 py-2"><span className="text-lg">🥉</span><span><b>Giải Ba Đồng Đội</b> — 2 đội thua bán kết (đồng giải Ba, không đá tranh hạng 3)</span></div>
          <div className="flex items-center gap-2 rounded-xl bg-violet-50 px-3 py-2"><span className="text-lg">🎖️</span><span><b>Giải Khuyến khích</b> — đội thua play-off (hạng 5)</span></div>
        </div>
        <p className="mt-2 text-xs text-slate-500">Từ play-off trở đi thua là bị loại.</p>
      </Card>
      <Card>
        <SectionTitle>Các đội</SectionTitle>
        <div className="space-y-3">
          {state.teams.map((t) => (
            <div key={t.id} className="rounded-xl border border-violet-100 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-[#2e1065]">{t.name}</span>
                {t.branch && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-700">Nhánh {t.branch === 'N1' ? '1' : '2'}</span>}
                {!t.branch && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-500">Chưa xếp nhánh</span>}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1 text-sm sm:grid-cols-4">
                {POSITIONS.map((pos) => {
                  const m = t.members.find((x) => x.position === pos);
                  return (
                    <div key={pos} className="rounded-lg bg-violet-50 px-2 py-1">
                      <span className="font-bold text-violet-700">{POSITION_LABEL[pos]}: </span>
                      {m ? m.name : <span className="text-slate-400">chưa có</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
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
            <button onClick={saveName} className="rounded-lg bg-[#5b21b6] px-2 py-1 text-xs font-bold text-white">Lưu</button>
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
          <button onClick={doReplace} className="rounded-lg bg-[#5b21b6] px-3 py-1.5 text-xs font-bold text-white">Xác nhận thay</button>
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
          <button onClick={addPlayer} className="rounded-xl bg-[#5b21b6] px-4 py-2 text-sm font-bold text-white">Thêm</button>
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
export function DrawTab({ state, act, confirm, notify, onDrawn, busy }: TabProps) {
  const [swapA, setSwapA] = useState('');
  const [swapB, setSwapB] = useState('');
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

  return (
    <div className="space-y-4">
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
            <button onClick={doDraw} disabled={busy} className="mt-2 w-full rounded-xl bg-[#5b21b6] px-4 py-3 text-base font-black text-white disabled:opacity-50 sm:w-auto">
              Bốc thăm lượt này
            </button>
          </div>
        )}
        <div className="mt-4">
          <button
            onClick={() =>
              confirm(
                'Đặt lại toàn bộ bốc thăm?',
                'Sẽ xóa toàn bộ kết quả bốc thăm, đội đã xếp, nhánh, nhật ký bốc thăm và điểm các trận đã đánh (nếu có) để bốc lại từ đầu. Dùng để bốc thử thoải mái trước ngày thi đấu, rồi đặt lại trước giờ bốc chính thức.',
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
          {state.draw_events.map((ev) => {
            const isLast = lastTurnByRound[ev.round] === ev.turn;
            return (
              <li key={ev.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-violet-50 px-3 py-2 text-sm">
                <span className="font-bold text-[#2e1065]">Vòng {ev.round} · Lượt {ev.turn}</span>
                <span>{ev.woman_name} bốc được <b>{ev.player_name}</b> (Đội {ev.team_id})</span>
                <button
                  disabled={isLast}
                  title={isLast ? 'Lượt cuối vòng không bốc lại được' : 'Bốc lại lượt này (đổi với lượt sau cùng vòng)'}
                  onClick={() =>
                    confirm('Bốc lại lượt này?', `Lượt ${ev.turn} vòng ${ev.round} (${ev.woman_name} bốc được ${ev.player_name}) sẽ đổi vận động viên với lượt sau cùng vòng.`, async () => {
                      const s = await act('redrawDraw', { eventId: ev.id });
                      if (s) notify('Đã bốc lại lượt này.');
                    })
                  }
                  className="ml-auto rounded-lg bg-violet-100 px-2 py-1 text-xs font-bold text-violet-700 disabled:opacity-40"
                >
                  Bốc lại
                </button>
              </li>
            );
          })}
        </ol>
      </Card>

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
          <button onClick={doSwap} className="rounded-xl bg-[#5b21b6] px-4 py-2 text-sm font-bold text-white">Đổi chỗ</button>
        </div>
        <p className="mt-2 text-xs text-slate-500">Chỉ đổi được 2 người cùng vị trí, khác đội. Đã bốc {assignedMen.length} nam vào đội.</p>
      </Card>

      <Card>
        <SectionTitle>Xếp nhánh đấu</SectionTitle>
        <p className="mb-2 text-sm text-slate-600">Nhánh 1 tối đa 3 đội, Nhánh 2 tối đa 2 đội. Xếp sau khi bốc thăm xong.</p>
        {ds.done && !state.pairings.some((p) => p.matches.some((m) => m.status !== 'scheduled')) && (
          <button
            onClick={() =>
              confirm(
                'Chia nhánh ngẫu nhiên?',
                'Hệ thống sẽ xáo ngẫu nhiên: 3 đội vào Nhánh 1, 2 đội vào Nhánh 2. Vẫn chỉnh tay từng đội bên dưới nếu muốn.',
                async () => {
                  const s = await act('randomizeBranches');
                  if (s) notify('Đã chia nhánh ngẫu nhiên.');
                },
              )
            }
            className="mb-3 w-full rounded-xl bg-[#5b21b6] px-4 py-3 text-base font-black text-white sm:w-auto"
          >
            Chia nhánh ngẫu nhiên
          </button>
        )}
        {!ds.done && <p className="mb-2 text-xs text-slate-500">Bốc thăm xong 15 lượt sẽ hiện nút chia nhánh ngẫu nhiên.</p>}
        <div className="space-y-2">
          {state.teams.map((t) => (
            <div key={t.id} className="flex items-center gap-2 text-sm">
              <span className="w-14 font-bold text-[#2e1065]">{t.name}</span>
              <select
                value={t.branch ?? ''}
                onChange={async (e) => {
                  const v = e.target.value === '' ? null : e.target.value;
                  const s = await act('setTeamBranch', { teamId: t.id, branch: v });
                  if (s) notify(v ? `${t.name} vào Nhánh ${v === 'N1' ? '1' : '2'}.` : `${t.name} chưa xếp nhánh.`);
                }}
                className="rounded-lg border border-violet-300 px-2 py-1"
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
export function ScheduleTab({ state }: TabProps) {
  return (
    <div className="space-y-4">
      <Card>
        <p className="text-sm text-slate-700">
          <b>{TOURNAMENT.dateLabel}</b> · Bắt đầu <b>{TOURNAMENT.startLabel}</b> · Trọng tài chính <b>{TOURNAMENT.referee}</b> · <b>{TOURNAMENT.courts} sân</b> · Các trận xếp đan xen theo lượt để vận động viên được nghỉ: 2 sân chạy song song, mỗi lượt 15 phút, nghỉ 5 phút giữa các lượt (10 phút trước trận Đua 80). Vòng nhánh và bán kết nghỉ ít nhất 25 phút giữa 2 trận, play-off và chung kết nghỉ 15 phút.
        </p>
        <p className="mt-2 text-sm text-slate-700">
          Giờ hiển thị chỉ là <b>dự kiến</b> — trận có thể nhanh hoặc chậm hơn. Khi trận đầu tiên bắt đầu, giờ bắt đầu thực tế đó làm <b>mốc chuẩn</b> và các trận sau tự dời theo giờ kết thúc thật. Giờ bắt đầu và kết thúc thực tế của mỗi trận được ghi lại vào số liệu.
        </p>
      </Card>
      {state.pairings.map((p) => (
        <Card key={p.id}>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-extrabold text-[#2e1065]">{p.label} · {p.id}</h3>
            {isTieFinished(p) && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">Đã đấu xong</span>}
          </div>
          <p className="mt-1 text-sm font-bold">
            {p.team_a_name ?? 'Chưa xếp đội'} <span className="text-slate-400">vs</span> {p.team_b_name ?? 'Chưa xếp đội'}
          </p>
          <TieWinnerBanner p={p} />
          <div className="mt-2 space-y-1">
            {p.matches.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-violet-50 px-2 py-1.5 text-sm">
                <span className="w-32 font-semibold">Trận {m.match_no} · Sân {m.court}</span>
                <span className="flex-1">{m.pair_a ?? '—'} vs {m.pair_b ?? '—'}</span>
                <ScoreLine m={m} />
                {m.match_no === 4 && m.score_a != null && m.score_b != null && (
                  <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-800">Tổng {m.score_a}–{m.score_b}</span>
                )}
                <span className="text-slate-500">
                  {fmtTimeVN(m.projected_start)} – {fmtTimeVN(m.projected_end)}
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
            ))}
          </div>
        </Card>
      ))}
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
      {m.match_no === 4 && <p className="text-xs text-slate-500">Trận 4 chạm 21 là thắng trận. Đội nào chạm 80 tổng trước thì thắng cặp.</p>}
      <div className="mt-2 flex items-center gap-2">
        <button onClick={() => act('tapScore', { matchId: m.id, side: 'a', delta: 1 })} className="h-11 flex-1 rounded-xl bg-[#5b21b6] text-lg font-black text-white">+1</button>
        <span className="w-28 text-center text-2xl font-black text-[#2e1065]"><ScoreLine m={m} /></span>
        <button onClick={() => act('tapScore', { matchId: m.id, side: 'b', delta: 1 })} className="h-11 flex-1 rounded-xl bg-[#5b21b6] text-lg font-black text-white">+1</button>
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
        <button onClick={saveScore} className="rounded-lg bg-[#5b21b6] px-3 py-1.5 text-sm font-bold text-white">Lưu điểm tay</button>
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
            <button onClick={saveTimes} className="rounded-lg bg-[#5b21b6] px-3 py-1.5 text-xs font-bold text-white">Lưu giờ</button>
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
            <span className="font-semibold">Đội thắng cặp:</span>
            <select
              value={p.winner_team_id ? String(p.winner_team_id) : ''}
              onChange={async (e) => {
                const v = e.target.value;
                const s = await act('setPairingWinner', { pairingId: p.id, teamId: v === '' ? null : Number(v) });
                if (s) notify(v === '' ? 'Đã xóa đội thắng cặp (chạy lại theo trận 4).' : `Đội thắng cặp: Đội ${v}.`);
              }}
              className="rounded-lg border border-violet-300 px-2 py-1"
            >
              <option value="">— Tự tính theo trận 4 —</option>
              {p.team_a_id && <option value={p.team_a_id}>{p.team_a_name}</option>}
              {p.team_b_id && <option value={p.team_b_id}>{p.team_b_name}</option>}
            </select>
            <button
              onClick={() => confirm('Đặt lại cả cặp?', `Xóa điểm của cả 4 trận trong cặp ${p.id} và đội thắng cặp.`, async () => {
                const s = await act('resetPairing', { pairingId: p.id });
                if (s) notify(`Đã đặt lại cặp ${p.id}.`);
              })}
              className="rounded-lg bg-red-100 px-3 py-1.5 text-xs font-bold text-red-700"
            >
              Đặt lại cả cặp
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
  return (
    <div className="space-y-4">
      {branches.map((b) => {
        const rows = state.standings.filter((s) => s.branch === b.id);
        return (
          <Card key={b.id}>
            <SectionTitle>{b.label}</SectionTitle>
            {rows.length === 0 && <p className="text-sm text-slate-500">Chưa xếp nhánh.</p>}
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
                    <th className="text-center">Hiệu số</th>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Xếp theo: số cặp thắng → hiệu số (+1 thắng cặp / −1 thua cặp) → tổng điểm ghi. {b.id === 'N1' ? 'Nhất nhánh 1 vào bán kết 1, nhì vào bán kết 2, ba vào play-off.' : 'Nhất nhánh 2 vào bán kết 2, nhì vào play-off.'}
            </p>
          </Card>
        );
      })}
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
            <p>Giải Nội Bộ Phúc Long Badminton lần 2 năm 2026 thi đấu theo thể thức Cuộc Đua 80 Điểm. 5 đội, mỗi đội 4 vận động viên (1 A, 1 B1, 1 B2, 1 Nữ). Chia 2 nhánh: Nhánh 1 có 3 đội đánh vòng tròn (3 cặp), Nhánh 2 có 2 đội (1 cặp). Sau vòng nhánh: play-off (hạng 3 Nhánh 1 gặp hạng 2 Nhánh 2), 2 bán kết và chung kết. Tổng cộng 8 cặp đấu, 32 trận.</p>
          </section>
          <section>
            <h3 className="font-extrabold text-[#2e1065]">2. Cách tính điểm từng cặp</h3>
            <p>Mỗi cặp đấu có 4 trận đôi: trận 1 cặp (B1+B2) đấu với cặp (B1+B2), trận 2 cặp (A+Nữ) đấu với cặp (A+Nữ), trận 3 cặp (B1+Nữ) đấu với cặp (B1+Nữ), trận 4 cặp (A+B2) đấu với cặp (A+B2) (Đua 80). Cả 4 trận đều đánh chạm 21 là thắng trận, không cần cách 2 — trận 4 cũng đánh đến chạm 21 như vòng loại. Đội thắng CẶP (chung cuộc) thì tính theo tổng điểm: tổng điểm = điểm 3 trận đầu + điểm trận 4; đội nào chạm 80 tổng điểm trước thì thắng chung cuộc. Nếu trận 4 kết thúc mà chưa đội nào chạm 80 tổng thì đội có tổng điểm cao hơn thắng cặp. Đội thắng cặp được tính 1 trận thắng và hiệu số +1 cho vòng nhánh (đội thua −1) — kể cả khi tổng điểm cuối của đội thắng thấp hơn (ví dụ trận 4 thua 16–21 nhưng đã chạm 80 trước thì vẫn thắng cặp và được +1). Vòng play-off, bán kết và chung kết vẫn đánh đủ 4 trận như vòng nhánh.</p>
          </section>
          <section>
            <h3 className="font-extrabold text-[#2e1065]">3. Xếp hạng nhánh</h3>
            <p>Xếp theo số cặp thắng, rồi hiệu số (+1 mỗi cặp thắng, −1 mỗi cặp thua), rồi tổng điểm ghi. Nhất Nhánh 1 vào bán kết 1, nhì Nhánh 1 vào bán kết 2, ba Nhánh 1 vào play-off; nhất Nhánh 2 vào bán kết 2, nhì Nhánh 2 vào play-off. Thắng play-off vào bán kết 1.</p>
          </section>
          <section>
            <h3 className="font-extrabold text-[#2e1065]">4. Bốc thăm</h3>
            <p>5 nữ bốc thăm trực tiếp trên web: vòng A, rồi B1, rồi B2 — tổng 15 lượt, bốc ngẫu nhiên. Bốc lại được 1 lượt (đổi với lượt sau cùng vòng, trừ lượt cuối vòng). Đổi chỗ được 2 vận động viên cùng vị trí giữa 2 đội. Sau khi bốc thăm xong, bấm &quot;Chia nhánh ngẫu nhiên&quot; để xếp 3 đội vào Nhánh 1 và 2 đội vào Nhánh 2 (vẫn chỉnh tay từng đội nếu muốn). Ban tổ chức có thể đặt lại toàn bộ bốc thăm để bốc thử trước giờ bốc chính thức.</p>
          </section>
          <section>
            <h3 className="font-extrabold text-[#2e1065]">5. Đồng hồ và lịch đấu</h3>
            <p>Đồng hồ đếm lên từ lúc bắt đầu trận tới khi kết thúc và ghi thời lượng thật (15 phút chỉ là tham chiếu, không tự kết thúc). Giờ trong lịch thi đấu chỉ là dự kiến — trận có thể nhanh hoặc chậm hơn. Chỉ khi trận đầu tiên bắt đầu thì giờ mới chính xác: giờ bắt đầu thực tế đó làm mốc chuẩn, và giờ bắt đầu/kết thúc thực tế của từng trận được ghi vào số liệu; các trận sau dời theo giờ kết thúc thật (trận nhanh thì lịch kéo sớm lại, trận chậm thì đẩy lùi). Lịch đấu xếp đan xen theo lượt để vận động viên được nghỉ: 2 sân chạy song song, mỗi lượt 15 phút, nghỉ 5 phút giữa các lượt (10 phút trước trận Đua 80); vòng nhánh và bán kết nghỉ ít nhất 25 phút giữa 2 trận của cùng 1 vận động viên, play-off và chung kết nghỉ 15 phút.</p>
          </section>
          <section>
            <h3 className="font-extrabold text-[#2e1065]">6. Sửa sai trong lúc đấu</h3>
            <p>Trọng tài sửa ngay trên web: bấm −1 hoặc hoàn tác điểm vừa bấm, nhập điểm tay, mở lại trận đã kết thúc nhầm (giữ nguyên điểm), sửa giờ bắt đầu/kết thúc bằng tay, đặt lại 1 trận hoặc cả cặp, đổi hoặc xóa đội thắng cặp. Mọi thao tác xóa đều hỏi xác nhận trước.</p>
          </section>
          <section>
            <h3 className="font-extrabold text-[#2e1065]">7. Giải thưởng</h3>
            <p>Vô Địch Đồng Đội (Giải Nhất): đội vô địch chung kết. Giải Nhì Đồng Đội: đội thua chung kết. Giải Ba Đồng Đội: 2 đội thua bán kết (đồng giải Ba, không đá tranh hạng 3). Giải Khuyến khích: đội thua play-off (hạng 5). Từ play-off trở đi thua là bị loại.</p>
          </section>
        </div>
      </Card>
    </div>
  );
}

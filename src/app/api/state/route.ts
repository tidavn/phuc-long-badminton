import { assembleState } from '@/lib/actions';

export async function GET() {
  try {
    const state = await assembleState();
    return Response.json({ ok: true, data: state });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Không tải được dữ liệu giải.';
    return Response.json({ ok: false, error: msg }, { status: 500 });
  }
}

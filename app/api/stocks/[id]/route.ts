import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const pool = getPool();
  const { rowCount } = await pool.query('DELETE FROM stocks WHERE id = $1', [Number(id)]);
  if (!rowCount) {
    return NextResponse.json({ error: '找不到此股票' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}

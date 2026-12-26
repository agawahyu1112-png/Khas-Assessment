import { NextResponse } from 'next/server';
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js';
import { createServerSupabase } from '@/lib/supabase/server';

function getAdminClient() {
  return createSupabaseAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

async function verifySuperAdmin() {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  return profile?.role === 'super_admin' ? user : null;
}

// GET: Ambil semua akun
export async function GET() {
  const admin = await verifySuperAdmin();
  if (!admin) return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });

  const { data, error } = await getAdminClient()
    .from('profiles')
    .select('id, full_name, email, role, is_active, created_at')
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ users: data });
}

// POST: Tambah akun baru
export async function POST(req: Request) {
  const admin = await verifySuperAdmin();
  if (!admin) return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });

  const { email, password, full_name, role } = await req.json();
  if (!email || !password || !full_name || !role) {
    return NextResponse.json({ error: 'Semua kolom wajib diisi' }, { status: 400 });
  }

  const adminClient = getAdminClient();
  const { data: created, error: authErr } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name },
  });

  if (authErr || !created.user) {
    return NextResponse.json({ error: authErr?.message || 'Gagal buat akun' }, { status: 400 });
  }

  const { error: profErr } = await adminClient.from('profiles').upsert({
    id: created.user.id,
    email,
    full_name,
    role,
  });

  if (profErr) return NextResponse.json({ error: profErr.message }, { status: 500 });
  return NextResponse.json({ ok: true, id: created.user.id });
}

// PATCH: Ubah role / nama / status aktif
export async function PATCH(req: Request) {
  const admin = await verifySuperAdmin();
  if (!admin) return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });

  const { id, full_name, role, password } = await req.json();
  if (!id) return NextResponse.json({ error: 'ID user wajib ada' }, { status: 400 });

  const adminClient = getAdminClient();
  if (password && password.length >= 6) {
    const { error: pwErr } = await adminClient.auth.admin.updateUserById(id, { password });
    if (pwErr) return NextResponse.json({ error: pwErr.message }, { status: 400 });
  }

  const updates: Record<string, string> = {};
  if (full_name) updates.full_name = full_name;
  if (role) updates.role = role;

  if (Object.keys(updates).length > 0) {
    const { error } = await adminClient.from('profiles').update(updates).eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

// DELETE: Hapus akun
export async function DELETE(req: Request) {
  const admin = await verifySuperAdmin();
  if (!admin) return NextResponse.json({ error: 'Akses ditolak' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'ID user wajib ada' }, { status: 400 });
  if (id === admin.id) {
    return NextResponse.json({ error: 'Tidak bisa menghapus akun sendiri' }, { status: 400 });
  }

  const { error } = await getAdminClient().auth.admin.deleteUser(id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

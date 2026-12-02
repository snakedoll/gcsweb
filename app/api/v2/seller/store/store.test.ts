// @vitest-environment node
import { Prisma } from '@prisma/client';
import { getServerSession } from 'next-auth';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/db';
import { GET as getCheckId } from './check-id/route';
import { DELETE, GET, PATCH, POST } from './route';
import { deleteStoreWithoutSales } from '@/lib/qrshop/store-delete';
import { hasStorePaidSale } from '@/lib/qrshop/sales-history';
import { GET as getQrCode } from './qrcode/route';

vi.mock('@/lib/db', () => ({
  prisma: {
    store: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    $transaction: vi.fn(),
  },
}));
vi.mock('@/lib/qrshop/store-delete', () => ({ deleteStoreWithoutSales: vi.fn() }));
vi.mock('@/lib/qrshop/sales-history', () => ({ hasStorePaidSale: vi.fn() }));
vi.mock('next-auth', () => ({ getServerSession: vi.fn() }));
vi.mock('@/lib/auth', () => ({ authOptions: {} }));

const store = prisma.store as unknown as Record<'findUnique' | 'create' | 'update', ReturnType<typeof vi.fn>>;
const paidSale = hasStorePaidSale as unknown as ReturnType<typeof vi.fn>;
const session = getServerSession as unknown as ReturnType<typeof vi.fn>;

const json = (body: unknown) =>
  new Request('http://localhost/api', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });
const uniqueError = (target: string) =>
  new Prisma.PrismaClientKnownRequestError('unique', { code: 'P2002', clientVersion: 'test', meta: { target: [target] } });

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('NEXTAUTH_URL', 'https://example.com');
  session.mockResolvedValue({ user: { id: 'u1' } });
});

describe('POST /api/v2/seller/store', () => {
  it('비로그인은 401', async () => {
    session.mockResolvedValue(null);
    expect((await POST(json({ name: '가게', storeSlug: 'abcd' }))).status).toBe(401);
  });

  it('형식이 틀리면 400과 짧은 메시지', async () => {
    const res = await POST(json({ name: '가게', storeSlug: 'ABC' }));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: 'INVALID_INPUT', message: '유효하지 않은 상점 아이디' });
  });

  it('이미 상점이 있으면 아이디가 겹쳐도 STORE_ALREADY_EXISTS이고 생성하지 않는다', async () => {
    store.findUnique.mockResolvedValue({ storeId: 's0' });
    const res = await POST(json({ name: '가게', storeSlug: 'abcd' }));
    expect(res.status).toBe(409);
    expect((await res.json()).code).toBe('STORE_ALREADY_EXISTS');
    expect(store.create).not.toHaveBeenCalled();
  });

  it('동시 요청으로 아이디가 겹치면 STORE_SLUG_TAKEN', async () => {
    store.findUnique.mockResolvedValue(null);
    store.create.mockRejectedValue(uniqueError('storeSlug'));
    const res = await POST(json({ name: '가게', storeSlug: 'abcd' }));
    expect(res.status).toBe(409);
    expect((await res.json()).code).toBe('STORE_SLUG_TAKEN');
  });

  it('성공하면 @가 붙은 storeUrl을 돌려주고 소유자를 현재 사용자로 저장한다', async () => {
    store.findUnique.mockResolvedValue(null);
    store.create.mockResolvedValue({ storeId: 's1', name: '가게', storeSlug: 'abcd' });
    const res = await POST(json({ name: ' 가게 ', storeSlug: 'abcd' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      status: 'success',
      data: { storeId: 's1', name: '가게', storeSlug: 'abcd', storeUrl: 'https://example.com/QRshop/@abcd' },
    });
    expect(store.create.mock.calls[0][0].data).toEqual({ userId: 'u1', name: '가게', storeSlug: 'abcd' });
  });
});

describe('GET /api/v2/seller/store/check-id', () => {
  const req = (q: string) => new Request(`http://localhost/api/v2/seller/store/check-id${q}`);

  it('사용 중이 아니면 available true', async () => {
    store.findUnique.mockResolvedValue(null);
    expect(await (await getCheckId(req('?storeSlug=abcd'))).json()).toEqual({ status: 'success', data: { available: true } });
  });

  it('사용 중이면 available false', async () => {
    store.findUnique.mockResolvedValue({ storeId: 's9' });
    expect((await (await getCheckId(req('?storeSlug=abcd'))).json()).data.available).toBe(false);
  });

  it('누락·형식 불일치는 400', async () => {
    expect((await getCheckId(req(''))).status).toBe(400);
    expect((await getCheckId(req('?storeSlug=@abcd'))).status).toBe(400);
  });
});

describe('GET /api/v2/seller/store', () => {
  it('상점이 없으면 data null', async () => {
    store.findUnique.mockResolvedValue(null);
    expect(await (await GET()).json()).toEqual({ status: 'success', data: null });
  });

  it('로그인한 사용자의 상점을 createdAt과 hasSalesHistory 포함해 돌려준다', async () => {
    store.findUnique.mockResolvedValue({ storeId: 's1', name: '가게', storeSlug: 'abcd', createdAt: new Date('2026-10-02T00:00:00.000Z') });
    paidSale.mockResolvedValue(true);
    const body = await (await GET()).json();
    expect(body.data).toMatchObject({
      storeId: 's1',
      storeUrl: 'https://example.com/QRshop/@abcd',
      createdAt: '2026-10-02T00:00:00.000Z',
      hasSalesHistory: true,
    });
    expect(store.findUnique.mock.calls[0][0].where).toEqual({ userId: 'u1' });
    expect(paidSale.mock.calls[0][0]).toBe('s1');
  });
});

describe('PATCH /api/v2/seller/store', () => {
  const current = { storeId: 's1', name: '가게', storeSlug: 'abcd' };
  const patch = (body: unknown) => PATCH(json(body));

  it('둘 다 없으면 400', async () => {
    expect((await patch({})).status).toBe(400);
  });

  it('상점이 없으면 404', async () => {
    store.findUnique.mockResolvedValue(null);
    expect((await patch({ name: '새이름' })).status).toBe(404);
  });

  it('로그인한 사용자의 상점을 고치고, 상점명만 바꾸면 URL을 재발급하지 않는다', async () => {
    store.findUnique.mockResolvedValue(current);
    store.update.mockResolvedValue({ ...current, name: '새이름' });
    const body = await (await patch({ name: '새이름' })).json();
    expect(body.data).toMatchObject({ name: '새이름', storeUrl: 'https://example.com/QRshop/@abcd', urlReissued: false });
    expect(store.findUnique.mock.calls[0][0].where).toEqual({ userId: 'u1' });
    expect(store.update.mock.calls[0][0]).toMatchObject({ where: { storeId: 's1' }, data: { name: '새이름' } });
  });

  it('아이디를 바꾸면 새 URL과 urlReissued true', async () => {
    store.findUnique.mockResolvedValue(current);
    store.update.mockResolvedValue({ ...current, storeSlug: 'newslug' });
    const body = await (await patch({ storeSlug: 'newslug' })).json();
    expect(body.data).toMatchObject({ storeUrl: 'https://example.com/QRshop/@newslug', urlReissued: true });
    expect(store.update.mock.calls[0][0].data).toEqual({ storeSlug: 'newslug' });
  });

  it('현재와 같은 값만 보내면 UPDATE 없이 현재 값을 돌려준다', async () => {
    store.findUnique.mockResolvedValue(current);
    const body = await (await patch({ name: '가게', storeSlug: 'abcd' })).json();
    expect(body.data).toMatchObject({ name: '가게', storeSlug: 'abcd', urlReissued: false });
    expect(store.update).not.toHaveBeenCalled();
  });

  it('다른 상점이 쓰는 아이디면 409 STORE_SLUG_TAKEN', async () => {
    store.findUnique.mockResolvedValue(current);
    store.update.mockRejectedValue(uniqueError('storeSlug'));
    const res = await patch({ storeSlug: 'taken1' });
    expect(res.status).toBe(409);
    expect((await res.json()).code).toBe('STORE_SLUG_TAKEN');
  });
});

describe('GET /api/v2/seller/store/qrcode', () => {
  it('로그인한 사용자 상점의 현재 storeSlug URL로 SVG를 만든다', async () => {
    store.findUnique.mockResolvedValue({ storeSlug: 'abcd' });
    const body = await (await getQrCode()).json();
    expect(body.data.storeUrl).toBe('https://example.com/QRshop/@abcd');
    expect(body.data.svg).toContain('<svg');
    expect(store.findUnique.mock.calls[0][0].where).toEqual({ userId: 'u1' });
  });

  it('상점이 없으면 404', async () => {
    store.findUnique.mockResolvedValue(null);
    expect((await getQrCode()).status).toBe(404);
  });
});

describe('DELETE /api/v2/seller/store', () => {
  const remove = deleteStoreWithoutSales as unknown as ReturnType<typeof vi.fn>;
  const transaction = prisma.$transaction as unknown as ReturnType<typeof vi.fn>;

  beforeEach(() => {
    transaction.mockImplementation(async (fn: (tx: unknown) => unknown) => fn({}));
  });

  it('비로그인은 401', async () => {
    session.mockResolvedValue(null);
    expect((await DELETE()).status).toBe(401);
  });

  it('상점이 없으면 404이고 삭제하지 않는다', async () => {
    store.findUnique.mockResolvedValue(null);
    const res = await DELETE();
    expect(res.status).toBe(404);
    expect(store.findUnique.mock.calls[0][0].where).toEqual({ userId: 'u1' });
    expect(remove).not.toHaveBeenCalled();
  });

  it('판매이력이 있으면 409 STORE_HAS_SALES', async () => {
    store.findUnique.mockResolvedValue({ storeId: 's1' });
    remove.mockResolvedValue('HAS_SALES');
    const res = await DELETE();
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ code: 'STORE_HAS_SALES', message: '판매 이력이 있는 상점' });
  });

  it('판매이력이 없으면 삭제하고 storeId를 돌려준다', async () => {
    store.findUnique.mockResolvedValue({ storeId: 's1' });
    remove.mockResolvedValue('DELETED');
    const res = await DELETE();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'success', data: { storeId: 's1' } });
  });
});

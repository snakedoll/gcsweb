import { prisma } from '@/lib/db';
import { apiErrors, apiSuccess } from '@/lib/api-response';
import { hasStorePaidSale } from '@/lib/qrshop/sales-history';
import {
  createStoreSchema,
  INVALID_STORE_REQUEST,
  toStoreDetail,
  toStoreSummary,
  updateStoreSchema,
} from '@/lib/qrshop/store';
import { deleteStoreWithoutSales } from '@/lib/qrshop/store-delete';
import { isUniqueViolation, requireStoreUser, storeErrors } from '@/lib/qrshop/store-api';

/** 판매자 한 명에 상점은 하나라(Store.userId unique) 로그인한 사용자로 상점을 찾는다. */

const storeSelect = { storeId: true, name: true, storeSlug: true } as const;

export async function GET() {
  try {
    const auth = await requireStoreUser();
    if (!auth.ok) return auth.response;

    const store = await prisma.store.findUnique({
      where: { userId: auth.userId },
      select: { ...storeSelect, createdAt: true },
    });
    // 상점이 없는 것은 에러가 아니라 랜딩의 '미등록' 상태이므로 data: null로 응답한다.
    if (!store) return apiSuccess(null);

    return apiSuccess(toStoreDetail(store, await hasStorePaidSale(store.storeId)));
  } catch (error) {
    console.error('[v2/seller/store] GET error:', error);
    return apiErrors.serverError();
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireStoreUser();
    if (!auth.ok) return auth.response;

    const parsed = createStoreSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return apiErrors.invalidInput(parsed.error.issues[0]?.message ?? INVALID_STORE_REQUEST);
    }
    const { name, storeSlug } = parsed.data;

    // 이미 상점이 있으면 아이디가 겹치더라도 STORE_ALREADY_EXISTS를 우선한다.
    const existing = await prisma.store.findUnique({
      where: { userId: auth.userId },
      select: { storeId: true },
    });
    if (existing) return storeErrors.alreadyExists();

    try {
      const store = await prisma.store.create({
        data: { userId: auth.userId, name, storeSlug },
        select: storeSelect,
      });
      return apiSuccess(toStoreSummary(store));
    } catch (error) {
      // 중복확인과 등록 사이의 동시 요청은 DB unique 위반으로 잡는다.
      if (isUniqueViolation(error, 'userId')) return storeErrors.alreadyExists();
      if (isUniqueViolation(error, 'storeSlug')) return storeErrors.slugTaken();
      throw error;
    }
  } catch (error) {
    console.error('[v2/seller/store] POST error:', error);
    return apiErrors.serverError();
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireStoreUser();
    if (!auth.ok) return auth.response;

    const parsed = updateStoreSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return apiErrors.invalidInput(parsed.error.issues[0]?.message ?? INVALID_STORE_REQUEST);
    }

    const current = await prisma.store.findUnique({ where: { userId: auth.userId }, select: storeSelect });
    if (!current) return storeErrors.notFound();

    const { name, storeSlug } = parsed.data;
    // 아이디가 실제로 바뀐 경우에만 URL/QR코드가 재발급된다.
    const urlReissued = storeSlug !== undefined && storeSlug !== current.storeSlug;
    const nameChanged = name !== undefined && name !== current.name;

    // 바뀐 값이 없으면 UPDATE(와 updatedAt 갱신) 없이 현재 값을 그대로 돌려준다.
    if (!nameChanged && !urlReissued) {
      return apiSuccess({ ...toStoreSummary(current), urlReissued: false });
    }

    try {
      const updated = await prisma.store.update({
        where: { storeId: current.storeId },
        data: {
          ...(nameChanged ? { name } : {}),
          ...(urlReissued ? { storeSlug } : {}),
        },
        select: storeSelect,
      });
      return apiSuccess({ ...toStoreSummary(updated), urlReissued });
    } catch (error) {
      if (isUniqueViolation(error, 'storeSlug')) return storeErrors.slugTaken();
      throw error;
    }
  } catch (error) {
    console.error('[v2/seller/store] PATCH error:', error);
    return apiErrors.serverError();
  }
}

/**
 * 상점 삭제. soft delete 없이 즉시 hard delete 이며 상품·카테고리와 미결제 주문까지 함께 지운다.
 * 판매이력(결제완료 주문)이 있으면 삭제 버튼이 감춰지는 상점이라, 직접 호출해도 409 STORE_HAS_SALES 로 거부한다.
 */
export async function DELETE() {
  try {
    const auth = await requireStoreUser();
    if (!auth.ok) return auth.response;

    const current = await prisma.store.findUnique({ where: { userId: auth.userId }, select: { storeId: true } });
    if (!current) return storeErrors.notFound();

    const result = await prisma.$transaction((tx) => deleteStoreWithoutSales(tx, current.storeId));
    if (result === 'HAS_SALES') return storeErrors.hasSales();

    return apiSuccess({ storeId: current.storeId });
  } catch (error) {
    console.error('[v2/seller/store] DELETE error:', error);
    return apiErrors.serverError();
  }
}

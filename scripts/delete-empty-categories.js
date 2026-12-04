// #114 배포 뒤 한 번 실행: 상품이 0개인 카테고리를 지운다. 이후에는 상품 등록·수정·삭제 API가 그때그때 지운다.
// 기본은 시험 실행(롤백). 실제 반영은 --apply.
//   NODE_PATH="$(pwd)/node_modules" node --env-file=.env scripts/delete-empty-categories.js [--apply]
const { PrismaClient } = require('@prisma/client');

const p = new PrismaClient();
const apply = process.argv.includes('--apply');
class Rollback extends Error {}

const empty = { products: { none: {} } };
const stats = async (c) => ({
  categories: await c.onsiteProductCategory.count(),
  empty: await c.onsiteProductCategory.count({ where: empty }),
  products: await c.onsiteProduct.count(),
});

(async () => {
  console.log(apply ? 'MODE: apply' : 'MODE: dry-run (rollback)');
  console.log('BEFORE', JSON.stringify(await stats(p)));
  try {
    await p.$transaction(async (tx) => {
      const { count } = await tx.onsiteProductCategory.deleteMany({ where: empty });
      console.log('DELETED categories:', count);
      console.log('IN TX ', JSON.stringify(await stats(tx)));
      if (!apply) throw new Rollback();
    }, { timeout: 60000 });
  } catch (e) {
    if (!(e instanceof Rollback)) { console.log('FAILED', e.message); process.exitCode = 1; }
  }
  console.log('AFTER ', JSON.stringify(await stats(p)));
})().finally(() => p.$disconnect());

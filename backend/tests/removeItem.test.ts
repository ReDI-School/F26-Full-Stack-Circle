import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import cookieParser from 'cookie-parser';
import express from 'express';
import { AUTH_COOKIE, signToken } from '../src/libs/jwt';
import prisma from '../src/libs/prisma';
import homeRowRouter from '../src/routes/homeRowRoutes';
import itemRouter from '../src/routes/itemRoutes';
import shopRouter from '../src/routes/shopRoutes';
import threadRouter from '../src/routes/threadRoutes';

test('DELETE /api/items/:id against PostgreSQL', async (t) => {
  const sellerId = randomUUID();
  const buyerId = randomUUID();
  const fixtureKey = `remove-item-${sellerId}`;
  t.after(async () => {
    try {
      await prisma.$transaction([
        prisma.user.deleteMany({ where: { id: { in: [sellerId, buyerId] } } }),
        prisma.homeRow.deleteMany({ where: { key: fixtureKey } }),
        prisma.category.deleteMany({ where: { slug: fixtureKey } }),
      ]);
    } finally {
      await prisma.$disconnect();
    }
  });

  await prisma.user.createMany({
    data: [sellerId, buyerId].map((id) => ({
      id,
      email: `${id}@example.invalid`,
      name: 'Listing test user',
      passwordHash: 'unused',
    })),
  });
  const shop = await prisma.shop.create({ data: { name: 'Listing test shop', ownerId: sellerId } });
  const item = await prisma.item.create({
    data: {
      title: 'Desk lamp',
      description: 'Reading light',
      condition: 'GOOD',
      priceCents: 500,
      shop: { connect: { id: shop.id } },
      category: { create: { slug: fixtureKey, name: 'Lamps', emoji: '💡', tint: 0 } },
      photos: { create: { position: 0, url: 'https://example.invalid/lamp.jpg' } },
      homeRows: {
        create: {
          position: 0,
          homeRow: { create: { key: fixtureKey, title: 'Test row', position: 0 } },
        },
      },
    },
  });

  const app = express();
  app.use(cookieParser());
  app.use('/api/items', itemRouter);
  app.use('/api/shops', shopRouter);
  app.use('/api/home-rows', homeRowRouter);
  app.use('/api/threads', threadRouter);
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');

  const request = (method: string, path: string, userId?: string) =>
    fetch(`http://127.0.0.1:${address.port}/api${path}`, {
      method,
      headers: userId ? { Cookie: `${AUTH_COOKIE}=${signToken(userId)}` } : {},
    });

  const read = async (path: string, userId?: string) => {
    const response = await request('GET', path, userId);
    assert.equal(response.status, 200, `GET ${path}`);
    return response.json();
  };

  const itemPath = `/items/${item.id}`;
  const interest = await request('POST', `${itemPath}/interest`, buyerId);
  assert.equal(interest.status, 201);
  const { thread } = await interest.json();
  const threadPath = `/threads/${thread.id}`;
  const before = (await read(threadPath, buyerId)).thread;
  assert.equal(before.item.id, item.id);
  assert.equal(before.messages.length, 1);

  await t.test('rejects guests and non-owners without removing the item', async () => {
    assert.equal((await request('DELETE', itemPath)).status, 401);
    assert.equal((await request('DELETE', itemPath, buyerId)).status, 403);
    assert.equal((await read(itemPath)).item.id, item.id);
  });

  await t.test('returns 404 for an unknown listing', async () => {
    assert.equal((await request('DELETE', `/items/${randomUUID()}`, sellerId)).status, 404);
  });

  await t.test(
    'deletes once and returns an empty 204, including on concurrent requests',
    async () => {
      const attempts = await Promise.all([
        request('DELETE', itemPath, sellerId),
        request('DELETE', itemPath, sellerId),
      ]);
      assert.deepEqual(attempts.map((response) => response.status).sort(), [204, 404]);
      const deleted = attempts.find((response) => response.status === 204);
      assert.ok(deleted);
      assert.equal(await deleted.text(), '');
    }
  );

  await t.test('removes the listing, its photos and its curated slot', async () => {
    assert.equal(await prisma.itemPhoto.count({ where: { itemId: item.id } }), 0);
    assert.equal(await prisma.homeRowItem.count({ where: { itemId: item.id } }), 0);
    assert.equal((await request('GET', itemPath)).status, 404);
    assert.equal((await read(`/items?shopId=${shop.id}`)).total, 0);
    assert.deepEqual((await read(`/shops/${shop.id}`)).shop.items, []);
    const { rows } = await read('/home-rows');
    assert.deepEqual(rows.find((row: { key: string }) => row.key === fixtureKey)?.items, []);
  });

  await t.test('keeps the conversation and messages with a null item', async () => {
    const { threads } = await read('/threads', sellerId);
    const summary = threads.find((entry: { id: string }) => entry.id === thread.id);
    assert.ok(summary);
    assert.equal(summary.item, null);
    assert.equal(summary.lastMessage, before.messages[0].body);
    const detail = (await read(threadPath, buyerId)).thread;
    assert.equal(detail.item, null);
    assert.deepEqual(detail.messages, before.messages);
  });
});

import {after, before, describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {startServer} from './server-helper.js';

const valid = {roomId: 1, owner: 'Nam', title: 'Họp thử', date: '2030-05-06', startTime: '09:00', endTime: '10:00'};

describe('Booking API safety', () => {
  let server;
  before(async () => {
    server = await startServer();
  });
  after(async () => {
    await server.stop();
  });

  const post = (body) => server.api('/api/bookings', {method: 'POST', body});

  it('answers 400 and stays alive on broken JSON', async () => {
    assert.equal((await post('{bad')).status, 400);
    assert.equal((await post('null')).status, 400);
    assert.equal((await server.api('/api/bookings/1/cancel', {method: 'PATCH', body: '{bad'})).status, 400);
    assert.equal((await server.api('/api/health')).status, 200);
  });

  it('rejects a title made of spaces only', async () => {
    assert.equal((await post(JSON.stringify({...valid, title: '   '}))).status, 400);
  });

  it('rejects a date that does not exist', async () => {
    assert.equal((await post(JSON.stringify({...valid, date: '2030-02-31'}))).status, 400);
  });

  it('rejects a room that does not exist', async () => {
    assert.equal((await post(JSON.stringify({...valid, roomId: 9999}))).status, 400);
  });

  it('moves a booking to a free time', async () => {
    assert.equal((await post(JSON.stringify({...valid, date: '2030-05-07'}))).status, 201);
    const list = (await server.api('/api/bookings')).body;
    const target = list.find((booking) => booking.date === '2030-05-07');
    const moved = await server.api(`/api/bookings/${target.id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({startTime: '09:30', endTime: '10:30'}),
    });
    assert.equal(moved.status, 200);
  });

  it('refuses to move a booking onto another one', async () => {
    await post(JSON.stringify({...valid, date: '2030-05-08'}));
    await post(JSON.stringify({...valid, date: '2030-05-08', startTime: '11:00', endTime: '12:00'}));
    const list = (await server.api('/api/bookings')).body;
    const second = list.find((booking) => booking.date === '2030-05-08' && booking.startTime === '11:00');
    const moved = await server.api(`/api/bookings/${second.id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({startTime: '09:30', endTime: '10:30'}),
    });
    assert.equal(moved.status, 409);
  });

  it('lists rooms without bookedSlots when date query is omitted', async () => {
    const res = await server.api('/api/rooms');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body));
    assert.ok(res.body.length > 0);
    assert.equal(res.body[0].bookedSlots, undefined);
  });

  it('supports POST /api/bookings/:id/cancel with empty body and keeps cancel idempotent', async () => {
    const created = await post(JSON.stringify({...valid, date: '2030-05-09'}));
    assert.equal(created.status, 201);
    const list = (await server.api('/api/bookings')).body;
    const target = list.find((booking) => booking.date === '2030-05-09');

    const firstCancel = await server.api(`/api/bookings/${target.id}/cancel`, {method: 'POST'});
    assert.equal(firstCancel.status, 200);
    assert.deepEqual(firstCancel.body.cancelledIds, [target.id]);

    const secondCancel = await server.api(`/api/bookings/${target.id}/cancel`, {method: 'PATCH', body: ''});
    assert.equal(secondCancel.status, 200);
    assert.deepEqual(secondCancel.body.cancelledIds, []);
  });

  it('rejects broken JSON or empty body on reschedule with 400 and stays alive', async () => {
    const broken = await server.api('/api/bookings/1/reschedule', {method: 'PATCH', body: '{bad'});
    assert.equal(broken.status, 400);
    assert.equal(broken.body.error, 'Dữ liệu không hợp lệ');

    const empty = await server.api('/api/bookings/1/reschedule', {method: 'PATCH', body: ''});
    assert.equal(empty.status, 400);
    assert.equal(empty.body.error, 'Giờ kết thúc phải sau giờ bắt đầu');

    assert.equal((await server.api('/api/health')).status, 200);
  });

  it('returns 404 for unknown API endpoints', async () => {
    const res = await server.api('/api/unknown-endpoint');
    assert.equal(res.status, 404);
    assert.equal(res.body.error, 'Không tìm thấy');
  });
});

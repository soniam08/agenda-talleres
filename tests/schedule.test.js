import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sessions, filterSessions, readBookings, refreshBookingState, used, addBooking, cancelBooking, codeFingerprint } from '../dist/schedule.js';
const workshop = sessions[0];
const first = 'a'.repeat(64);
const second = 'b'.repeat(64);
test('combina día y categoría', () => {
  assert.deepEqual(filterSessions('07', 'Oficios').map(item => item.id), ['ceramica', 'sellos-goma']);
  assert.deepEqual(filterSessions('08', 'Oficios').map(item => item.id), ['papel-prensado']);
});
test('respeta aforo y preserva las plazas ficticias', () => {
  const full = sessions.find(item => item.id === 'fotos');
  const empty = {};
  assert.equal(addBooking(full, empty, 'Luna', first), empty);
  assert.equal(cancelBooking(full, empty, first), empty);
  assert.equal(addBooking(workshop, empty, ' ', first), empty);
});
test('solo cancela la reserva con el código correspondiente de esa sesión', () => {
  const one = addBooking(workshop, {}, 'Luna', first);
  const two = addBooking(workshop, one, 'Luna', second);
  assert.equal(used(workshop, two), workshop.booked + 2);
  assert.equal(cancelBooking(workshop, two, 'c'.repeat(64)), two);
  assert.equal(cancelBooking(sessions[1], two, first), two);
  assert.deepEqual(cancelBooking(workshop, two, first)[workshop.id], [{name:'Luna', fingerprint:second}]);
});
test('recupera reservas sin aceptar datos inválidos', () => {
  const bookings = addBooking(workshop, {}, 'Luna', first);
  assert.deepEqual(readBookings(JSON.stringify(bookings)), bookings);
  assert.throws(() => readBookings('{"ceramica":99}'));
  assert.throws(() => readBookings('[]'));
});
test('admite espacios exteriores y minúsculas al pegar el código', async () => {
  assert.equal(await codeFingerprint(' ABC-123 '), await codeFingerprint('abc-123'));
});

test('la semana tiene sesiones variadas en orden cronológico y aforos coherentes', () => {
  assert.equal(sessions.length, 18);
  assert.equal(new Set(sessions.map(session => session.id)).size, sessions.length);
  for (const [day, expected] of [['07', 6], ['08', 3], ['09', 3], ['10', 3], ['11', 3]]) {
    const daily = filterSessions(day, 'Todas');
    assert.equal(daily.length, expected);
    assert.deepEqual(daily.map(session => session.time), daily.map(session => session.time).sort());
    assert.equal(new Set(daily.map(session => session.category)).size, 3);
    assert.ok(daily.every(({ booked, capacity }) => booked >= 0 && booked <= capacity));
  }
});

test('sincroniza las plazas de otra pestaña y recupera el aforo cuando se cancela', () => {
  const one = addBooking(workshop, {}, 'Luna', first);
  const updated = refreshBookingState(() => JSON.stringify(one), {});
  assert.equal(updated.usable, true);
  assert.equal(used(workshop, updated.bookings), workshop.booked + 1);
  const cancelled = cancelBooking(workshop, updated.bookings, first);
  const refreshed = refreshBookingState(() => JSON.stringify(cancelled), updated.bookings);
  assert.equal(used(workshop, refreshed.bookings), workshop.booked);
  assert.deepEqual(refreshBookingState(() => null, updated.bookings), { bookings: {}, usable: true });
});

test('conserva el último estado válido si no se puede leer localStorage y permite recuperarse', () => {
  const previous = addBooking(workshop, {}, 'Luna', first);
  const invalid = refreshBookingState(() => '{incompleto', previous);
  assert.equal(invalid.bookings, previous);
  assert.equal(invalid.usable, false);
  assert.deepEqual(refreshBookingState(() => { throw new Error('Storage disabled'); }, previous), invalid);
  assert.deepEqual(refreshBookingState(() => JSON.stringify(previous), invalid.bookings), { bookings: previous, usable: true });
});

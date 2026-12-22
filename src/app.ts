import { days, sessions, filterSessions, readBookings, refreshBookingState, used, addBooking, cancelBooking, codeFingerprint, storageKey } from './schedule.js';

import type { Bookings, Session } from './schedule.js';
import { downloadReceipt } from './receipt.js';
import type { Receipt } from './receipt.js';

declare const bootstrap: { Offcanvas: { getOrCreateInstance(element: HTMLElement): { show(): void } } };

function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`No se encontró #${id}`);
  return element as T;
}
const category = byId<HTMLSelectElement>('category');
const dayButtons = byId('day-buttons');
const list = byId('sessions');
const drawer = byId('session-panel');
const reserve = byId<HTMLButtonElement>('reserve');
const release = byId<HTMLButtonElement>('cancel');
const form = byId<HTMLFormElement>('reserve-form');
const guestName = byId<HTMLInputElement>('guest-name');
const receipt = byId('receipt');
const manage = byId('manage');
const cancelForm = byId<HTMLFormElement>('cancel-form');
const panelStatus = byId('panel-status');
const offcanvas = bootstrap.Offcanvas.getOrCreateInstance(drawer);
let day = days[0].id;
const reserveSubmit = byId<HTMLButtonElement>('confirm-reserve');
const dismissReserve = byId<HTMLButtonElement>('dismiss-reserve');
const bookingToggle = byId<HTMLButtonElement>('toggle-bookings');
const bookingOverview = byId('bookings-overview');
const receiptCode = byId<HTMLInputElement>('receipt-code');
let bookings: Bookings = {};
let selected: Session | null = null;
let returnFocus: HTMLElement | null = null;
let currentReceipt: Receipt | null = null;
let usable = true;

function refreshBookings(): void {
  const state = refreshBookingState(() => localStorage.getItem(storageKey), bookings);
  bookings = state.bookings;
  usable = state.usable;
  const warning = byId('storage-warning');
  warning.classList.toggle('d-none', usable);
  warning.textContent = usable
    ? ''
    : 'No se pudieron leer las plazas guardadas. Se muestra el último estado conocido y no se sobrescribirá nada.';
}
refreshBookings();

function make<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text != null) node.textContent = text;
  return node;
}
function availability(session: Session) {
  const free = session.capacity - used(session, bookings);
  return free === 0 ? 'Sin plazas' : free === 1 ? '1 plaza libre' : `${free} plazas libres`;
}

function renderDays() {
  for (const item of days) {
    const col = make('div', 'col');
    const button = make('button', 'btn day');
    button.type = 'button';
    button.setAttribute('aria-label', item.long);
    button.setAttribute('aria-pressed', String(item.id === day));
    button.dataset.day = item.id;
    button.append(make('small', '', item.label), make('strong', '', item.id));
    button.addEventListener('click', () => {
      day = item.id;
      for (const option of dayButtons.querySelectorAll('button')) option.setAttribute('aria-pressed', String(option.dataset.day === day));
      renderList();
    });
    col.append(button);
    dayButtons.append(col);
  }
}

function renderList() {
  const currentDay = days.find(item => item.id === day);
  byId('selected-day').textContent = currentDay?.long ?? '';
  const matches = filterSessions(day, category.value);
  list.replaceChildren();
  byId('announce').textContent = matches.length === 1 ? '1 sesión visible' : `${matches.length} sesiones visibles`;
  if (!matches.length) {
    list.append(make('p', 'list-card p-4 mb-0', 'No hay talleres de esta categoría para el día seleccionado.'));
    return;
  }
  for (const session of matches) {
    const card = make('article', 'list-card');
    const row = make('div', 'session-row');
    const slot = make('div', 'col-auto slot align-self-stretch d-flex flex-column justify-content-center px-2 px-sm-3');
    const time = make('time', '', session.time);
    time.dateTime = `2027-04-${day}T${session.time}`;
    slot.append(time, make('small', '', session.duration));
    const details = make('div', 'session-info');
    details.append(make('h3', 'h6 mb-1', session.title), make('p', 'small text-body-secondary mb-0', `${session.category} · ${session.location}`));
    const controls = make('div', 'session-controls');
    const count = make('span', 'small availability' + (used(session, bookings) === session.capacity ? ' full' : ''), availability(session));
    const open = make('button', 'btn btn-sm btn-outline-primary', 'Ver sesión');
    open.type = 'button';
    open.dataset.session = session.id;
    open.setAttribute('aria-label', `Ver sesión: ${session.title}`);
    open.addEventListener('click', () => openSession(session, open));
    controls.append(count, open);
    row.append(slot, details, controls);
    card.append(row);
    list.append(card);
  }
}

function openSession(session: Session, source: HTMLElement, showManagement = false): void {
  selected = session;
  returnFocus = source;
  manage.hidden = !showManagement;
  panelStatus.textContent = '';
  renderPanel();
  offcanvas.show();
}
function renderBookingOverview(): void {
  const overviewList = byId('my-bookings');
  overviewList.replaceChildren();
  let total = 0;
  for (const session of sessions) {
    const entries = bookings[session.id] ?? [];
    if (!entries.length) continue;
    total += entries.length;
    const date = days.find(item => item.id === session.day)?.long ?? '';
    const row = make('li', 'booking-row d-flex flex-wrap justify-content-between align-items-center gap-2');
    const info = make('div', '');
    info.append(make('strong', 'd-block', session.title), make('small', 'text-body-secondary',
      `${date} · ${session.time} · ${entries.map(item => item.name).join(', ')}`));
    const manageButton = make('button', 'btn btn-sm btn-outline-primary', 'Gestionar');
    manageButton.type = 'button';
    manageButton.dataset.session = session.id;
    manageButton.setAttribute('aria-label', `Gestionar reservas: ${session.title}`);
    manageButton.addEventListener('click', () => openSession(session, manageButton, true));
    row.append(info, manageButton);
    overviewList.append(row);
  }
  byId('booking-total').textContent = String(total);
  const emptyMessage = byId('no-bookings');
  emptyMessage.hidden = usable && total > 0;
  emptyMessage.textContent = usable
    ? 'Todavía no tienes reservas en este navegador.'
    : 'No se pudieron leer las reservas guardadas.';
}
bookingToggle.addEventListener('click', () => {
  bookingOverview.hidden = !bookingOverview.hidden;
  bookingToggle.setAttribute('aria-expanded', String(!bookingOverview.hidden));
  byId('bookings-label').textContent = bookingOverview.hidden ? 'Mis reservas' : 'Ocultar reservas';
});

function renderPanel() {
  if (!selected) return;
  const count = used(selected, bookings);
  byId('panel-title').textContent = selected.title;
  byId('panel-meta').textContent = `${selected.location} · ${selected.time} · ${selected.duration}`;
  byId('panel-description').textContent = selected.description;
  const progress = byId('panel-progress');
  progress.setAttribute('aria-valuemax', String(selected.capacity));
  progress.setAttribute('aria-valuenow', String(count));
  const bar = progress.querySelector<HTMLElement>('.progress-bar');
  if (bar) bar.style.width = `${100 * count / selected.capacity}%`;
  byId('panel-count').textContent = `${count} de ${selected.capacity} plazas ocupadas. ${availability(selected)}.`;
  reserve.disabled = !usable || count === selected.capacity;
  const names = bookings[selected.id] ?? [];
  byId('booking-names').replaceChildren(...names.map(item => make('li', '', item.name)));
  byId('booking-empty').hidden = names.length > 0;
  cancelForm.hidden = !usable || names.length === 0;
}
function applyChange(change: (current: Bookings) => Bookings): boolean {
  const current = readBookings(localStorage.getItem(storageKey));
  const next = change(current);
  if (next !== current) localStorage.setItem(storageKey, JSON.stringify(next));
  bookings = next;
  renderPanel();
  renderList();
  renderBookingOverview();
  return next !== current;
}
category.addEventListener('change', renderList);
function closeForm(restoreFocus = false) {
  form.hidden = true;
  form.reset();
  guestName.setCustomValidity('');
  reserve.hidden = false;
  release.hidden = false;
  reserveSubmit.hidden = true;
  dismissReserve.hidden = true;
  if (restoreFocus) (reserve.disabled ? release : reserve).focus();
}
reserve.addEventListener('click', () => {
  panelStatus.textContent = '';
  manage.hidden = true;
  reserve.hidden = true;
  release.hidden = true;
  reserveSubmit.hidden = false;
  dismissReserve.hidden = false;
  form.hidden = false;
  guestName.focus();
});
guestName.addEventListener('input', () => guestName.setCustomValidity(''));
form.addEventListener('submit', async event => {
  event.preventDefault();
  const name = guestName.value.trim();
  if (!name) {
    guestName.setCustomValidity('Escribe un nombre de ejemplo.');
    guestName.reportValidity();
    return;
  }
  const session = selected;
  if (!session || !usable) return;
  const submit = reserveSubmit;
  submit.disabled = true;
  try {
    const code = crypto.randomUUID().toUpperCase();
    const fingerprint = await codeFingerprint(code);
    if (selected !== session || form.hidden || !usable) return;
    if (!applyChange(current => addBooking(session, current, name, fingerprint))) {
      panelStatus.textContent = 'Ya no quedan plazas disponibles en esta sesión.';
      return;
    }
    closeForm();
    const date = days.find(item => item.id === session.day)?.long ?? '';
    currentReceipt = { name, session: session.title, date, time: session.time, location: session.location, code };
    byId('receipt-session').textContent = session.title;
    byId('receipt-summary').textContent = `${date} · ${session.time} · ${session.location} · ${name}`;
    receiptCode.value = code;
    byId('receipt-status').textContent = '';
    receipt.hidden = false;
    byId('receipt-title').focus();
    panelStatus.textContent = 'Plaza reservada en esta demo.';
  } catch {
    panelStatus.textContent = 'No se pudo guardar la reserva. Las plazas siguen igual.';
  } finally {
    submit.disabled = false;
  }
});
receiptCode.addEventListener('focus', () => receiptCode.select());
byId('copy-code').addEventListener('click', async () => {
  if (!currentReceipt) return;
  const code = currentReceipt.code;
  try {
    await navigator.clipboard.writeText(code);
    if (currentReceipt?.code === code) byId('receipt-status').textContent = 'Código copiado.';
  } catch {
    if (currentReceipt?.code !== code) return;
    receiptCode.focus();
    byId('receipt-status').textContent = 'Código seleccionado. Cópialo desde el campo.';
  }
});
byId('download-receipt').addEventListener('click', () => {
  if (currentReceipt) downloadReceipt(currentReceipt);
});
dismissReserve.addEventListener('click', () => closeForm(true));
release.addEventListener('click', () => {
  closeForm();
  panelStatus.textContent = '';
  manage.hidden = !manage.hidden;
  if (!manage.hidden) byId('manage-title').focus();
});
cancelForm.addEventListener('submit', async event => {
  event.preventDefault();
  const session = selected;
  if (!session || !usable) return;
  const submit = cancelForm.querySelector<HTMLButtonElement>('[type=submit]');
  if (!submit) return;
  submit.disabled = true;
  try {
    const fingerprint = await codeFingerprint(byId<HTMLInputElement>('cancel-code').value);
    if (selected !== session || manage.hidden || !usable) return;
    if (!applyChange(current => cancelBooking(session, current, fingerprint))) {
      panelStatus.textContent = 'El código no coincide con ninguna reserva de esta sesión.';
      return;
    }
    if (currentReceipt?.code.toLowerCase() === byId<HTMLInputElement>('cancel-code').value.trim().toLowerCase()) clearReceipt();
    cancelForm.reset();
    byId('manage-title').focus();
    panelStatus.textContent = 'Reserva cancelada. La plaza vuelve a estar disponible.';
  } catch {
    panelStatus.textContent = 'No se pudo cancelar la reserva.';
  } finally {
    submit.disabled = false;
  }
});
function clearReceipt(): void {
  receipt.hidden = true;
  receiptCode.value = '';
  currentReceipt = null;
}
drawer.addEventListener('hidden.bs.offcanvas', () => {
  closeForm();
  manage.hidden = true;
  cancelForm.reset();
  clearReceipt();
  const replacement = selected ? [...list.querySelectorAll('button')].find(button => button.dataset.session === selected?.id) : null;
  (returnFocus?.isConnected ? returnFocus : replacement ?? (!bookingOverview.hidden ? bookingToggle : category)).focus();
  selected = null;
  returnFocus = null;
});
// La actualización de localStorage se recibe solo en las demás pestañas.
window.addEventListener('storage', event => {
  if (event.storageArea !== localStorage || (event.key !== storageKey && event.key !== null)) return;

  const active = document.activeElement;
  const container = active && list.contains(active) ? list
    : active && bookingOverview.contains(active) ? bookingOverview : null;
  const focusedSession = active instanceof HTMLButtonElement ? active.dataset.session : undefined;

  const wasUsable = usable;
  refreshBookings();
  renderPanel();
  renderList();
  renderBookingOverview();

  if (selected && !form.hidden && (!usable || used(selected, bookings) >= selected.capacity)) {
    closeForm(true);
    panelStatus.textContent = usable
      ? 'Otra pestaña ha ocupado la última plaza disponible.'
      : 'No se pudieron leer las reservas. Vuelve a intentarlo cuando se recuperen.';
  } else if (selected && !usable) {
    panelStatus.textContent = 'No se pudieron leer las reservas. No se modificarán los datos.';
  } else if (selected && !wasUsable) {
    panelStatus.textContent = 'Reservas actualizadas.';
  }
  if (container && focusedSession) {
    const replacement = [...container.querySelectorAll('button')]
      .find(button => button.dataset.session === focusedSession);
    (replacement ?? (container === list ? category : bookingToggle)).focus();
  }
});
renderDays();
renderList();
renderBookingOverview();

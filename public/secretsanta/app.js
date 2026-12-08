import { apiOrigin } from './api-config.js';

const home = document.querySelector('#home');
const roomPanel = document.querySelector('#room');
const status = document.querySelector('#page-status');
const dialog = document.querySelector('#dialog');
const form = document.querySelector('#dialog-form');
const dialogTitle = document.querySelector('#dialog-title');
const dialogContent = document.querySelector('#dialog-content');
const dialogActions = document.querySelector('#dialog-actions');
const dialogError = document.querySelector('#dialog-error');
const storageKey = 'secret-santa.rooms.v1';

let saved = loadSaved();
let current = null;
let pending = false;
let refreshing = false;
let navigation = 0;
let submitForm;
let modalBusy = false;
let shownRecoveryCode = '';

function loadSaved() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (data && typeof data.rooms === 'object' && data.rooms !== null) return data;
  } catch {
    // Recovery codes also work in browsers that block local storage.
  }
  return { rooms: {}, last: null };
}

function persistSaved() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

function element(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value !== false && value !== undefined) node.setAttribute(name, value === true ? '' : value);
  }
  node.append(...children.flat());
  return node;
}

function button(label, action, style = 'secondary', id) {
  const control = element('button', { type: 'button', class: 'button ' + style, id }, label);
  control.addEventListener('click', action);
  return control;
}

function field(label, name, options) {
  return element('label', { class: 'field' }, element('span', {}, label), element('input', { name, ...options }));
}

function tell(message, isError = false) {
  status.hidden = !message;
  status.textContent = message;
  status.classList.toggle('error', isError);
}

async function request(path, data, token) {
  let response;
  try {
    response = await fetch(apiOrigin + '/api/' + path, {
      method: data ? 'POST' : 'GET',
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
      headers: {
        ...(data && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: 'Bearer ' + token })
      },
      body: data && JSON.stringify(data)
    });
  } catch {
    throw new Error('Can’t reach the room service. Check your connection and try again.');
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('The room service is temporarily unavailable. Please try again.');
  }
  if (!response.ok) throw Object.assign(new Error(payload.error || 'Something went wrong.'), { code: payload.code });
  return payload;
}

function requestKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function pageUrl(parameters = {}) {
  const url = new URL(location.href);
  url.search = new URLSearchParams(parameters);
  url.hash = '';
  return url;
}

function goHome({ focus = true, clearLast = false } = {}) {
  current = null;
  navigation++;
  if (clearLast) {
    saved.last = null;
    persistSaved();
  }
  history.replaceState(null, '', pageUrl());
  roomPanel.hidden = true;
  roomPanel.replaceChildren();
  home.hidden = false;
  document.querySelector('#header-restore').hidden = false;
  tell('');
  renderSaved();
  if (focus) document.querySelector('#home-heading').focus();
}

function renderSaved() {
  const entries = Object.entries(saved.rooms).sort(([a], [b]) => Number(b === saved.last) - Number(a === saved.last));
  const list = document.querySelector('#saved-rooms');
  list.replaceChildren(...entries.map(([id, entry]) => element('li', {},
    element('div', {}, element('strong', {}, entry.name), element('small', {}, 'Room ' + id)),
    button('Open room', () => openSaved(id), 'secondary')
  )));
  document.querySelector('#saved-section').hidden = !entries.length;
}

function roomRequest(id, token) {
  return request('rooms/' + id, undefined, token);
}

function showRoom(payload, token) {
  if (current?.room.id !== payload.id) navigation++;
  current = { room: payload, token };
  const person = payload.members.find(({ id }) => id === payload.me.id);
  saved.rooms[payload.id] = { token, name: person.name };
  saved.last = payload.id;
  const stored = persistSaved();
  history.replaceState(null, '', pageUrl({ room: payload.id }));
  home.hidden = true;
  roomPanel.hidden = false;
  document.querySelector('#header-restore').hidden = true;
  tell('');
  renderRoom();
  return stored;
}

async function openSaved(id) {
  const entry = saved.rooms[id];
  if (!entry || pending) return;
  const intent = ++navigation;
  tell('Opening your room…');
  try {
    const { room } = await roomRequest(id, entry.token);
    if (intent !== navigation) return;
    showRoom(room, entry.token);
    document.querySelector('#room-heading').focus();
  } catch (error) {
    if (intent !== navigation) return;
    if (['ROOM_GONE', 'SESSION_ENDED'].includes(error.code)) forgetRoom(id);
    renderSaved();
    tell(error.message, true);
  }
}

function forgetRoom(id) {
  delete saved.rooms[id];
  if (saved.last === id) saved.last = null;
  persistSaved();
}

function setDialogError(message) {
  dialogError.textContent = message;
  dialogError.hidden = !message;
}

function openDialog({ title, content, label, onSubmit, style = 'primary', cancel = 'Cancel' }) {
  dialogTitle.textContent = title;
  dialogContent.replaceChildren(...content);
  dialogActions.replaceChildren();
  submitForm = onSubmit;
  setDialogError('');
  if (cancel) dialogActions.append(button(cancel, () => { if (!modalBusy) dialog.close(); }));
  if (onSubmit) dialogActions.append(element('button', { class: 'button ' + style, type: 'submit' }, label));
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('input, button[type="submit"], [data-close]')?.focus();
  dialogContent.querySelector('input')?.focus();
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!submitForm || modalBusy) return;
  modalBusy = true;
  const action = submitForm;
  const submitButton = form.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  setDialogError('');
  try {
    await action(Object.fromEntries(new FormData(form)));
  } catch (error) {
    setDialogError(error.message);
  } finally {
    modalBusy = false;
    submitButton.disabled = false;
  }
});

dialog.querySelector('[data-close]').addEventListener('click', () => {
  if (!modalBusy) dialog.close();
});
dialog.addEventListener('cancel', (event) => {
  if (modalBusy) event.preventDefault();
});
dialog.addEventListener('close', () => {
  if (dialog.open) return;
  dialogContent.replaceChildren();
  dialogActions.replaceChildren();
  submitForm = null;
});

function wishlistField(value) {
  return field('Wishlist link', 'wishlist', {
    type: 'url', required: true, maxlength: 1000, placeholder: 'https://…', value
  });
}

function openEntry(mode, code) {
  navigation++;
  const key = requestKey();
  const restoring = mode === 'restore';
  const joining = mode === 'join';
  const content = [];
  if (restoring) {
    content.push(element('p', {}, 'Enter the private code you received when you registered. You’ll get a fresh code and your old session will end.'));
    content.push(field('Recovery code', 'recoveryCode', { required: true, maxlength: 90, autocomplete: 'off', spellcheck: 'false' }));
  } else {
    if (joining) content.push(field('Room code', 'code', {
      value: code, required: true, maxlength: 24, placeholder: 'ABCD-EFGH-JKLMN', autocomplete: 'off',
      autocapitalize: 'characters', spellcheck: 'false'
    }));
    content.push(field('Your name', 'name', { required: true, maxlength: 60, autocomplete: 'name' }), wishlistField());
  }

  const title = restoring ? 'Recover access' : joining ? 'Join a room' : 'Create a room';
  openDialog({
    title, content, label: restoring ? 'Restore access' : title,
    onSubmit: async (data) => {
      if (joining) {
        const id = data.code.toUpperCase().replace(/[\s-]/g, '').slice(0, 8);
        if (saved.rooms[id]) {
          try {
            const entry = saved.rooms[id];
            const { room } = await roomRequest(id, entry.token);
            showRoom(room, entry.token);
            dialog.close();
            document.querySelector('#room-heading').focus();
            return;
          } catch (error) {
            if (error.code !== 'SESSION_ENDED') throw error;
            forgetRoom(id);
          }
        }
      }
      const result = await request(mode, { ...data, requestKey: key });
      const stored = showRoom(result.room, result.token);
      openRecoveryCode(result.recoveryCode, stored);
    }
  });
}

function openRecoveryCode(code, stored = true) {
  const updated = shownRecoveryCode !== code;
  shownRecoveryCode = code;
  if (updated && current) renderRoom();
  const copy = button('Copy recovery code', () => copyText(code, copy), 'secondary');
  openDialog({
    title: 'Save your recovery code',
    content: [
      element('p', {}, 'Keep this code somewhere private. Use it if you switch devices or clear your browser data. Anyone with this code can access your room as you.'),
      element('input', { class: 'copy-field', type: 'text', value: code, readonly: true, 'aria-label': 'Your recovery code' }),
      copy,
      ...(!stored ? [element('p', { class: 'notice error' }, 'This browser couldn’t remember your room. Save this code before continuing.')] : [])
    ],
    label: 'Done', cancel: false,
    onSubmit: () => { dialog.close(); document.querySelector('#room-heading')?.focus(); }
  });
}

async function copyText(value, control) {
  try {
    await navigator.clipboard.writeText(value);
    const message = control.textContent;
    control.textContent = 'Copied';
    setTimeout(() => { control.textContent = message; }, 1300);
  } catch {
    const input = control.parentElement.querySelector('input[readonly]');
    if (input) {
      input.focus();
      input.select();
    } else {
      tell('Clipboard unavailable. Select and copy the invite code manually.', true);
    }
  }
}

for (const opener of document.querySelectorAll('[data-open]')) {
  opener.addEventListener('click', () => { if (!pending) openEntry(opener.dataset.open); });
}
document.querySelector('#home-link').addEventListener('click', (event) => {
  event.preventDefault();
  if (!pending) {
    shownRecoveryCode = '';
    goHome({ clearLast: true });
  }
});

async function act(action, data = {}, report = '') {
  if (!current || pending) return;
  const { room, token } = current;
  const at = navigation;
  const focusId = document.activeElement?.id;
  const controls = [...roomPanel.querySelectorAll('button:enabled, input:enabled, select:enabled')];
  pending = true;
  roomPanel.setAttribute('aria-busy', 'true');
  for (const control of controls) control.disabled = true;
  try {
    const payload = await request('rooms/' + room.id + '/actions',
      { action, round: room.round, revision: room.revision, ...data }, token);
    if (at !== navigation) return;
    if (payload.deleted) {
      forgetRoom(room.id);
      shownRecoveryCode = '';
      if (dialog.open) dialog.close();
      goHome();
      tell('The room was deleted.');
      return;
    }
    showRoom(payload.room, token);
    if (focusId && !dialog.open) document.getElementById(focusId)?.focus();
    if (report) tell(report);
    return payload;
  } catch (error) {
    if (at === navigation) {
      if (['ROOM_GONE', 'SESSION_ENDED'].includes(error.code)) endSession(error);
      if (dialog.open) throw error;
      tell(error.message, true);
    }
  } finally {
    pending = false;
    roomPanel.removeAttribute('aria-busy');
    for (const control of controls) control.disabled = false;
    if (focusId && !dialog.open && document.activeElement === document.body) {
      document.getElementById(focusId)?.focus();
    }
  }
}

function endSession(error) {
  if (!current) return;
  forgetRoom(current.room.id);
  shownRecoveryCode = '';
  if (dialog.open) dialog.close();
  goHome();
  tell(error.message, true);
}

function confirmAction(title, message, label, action, data = {}, style = 'danger', report = '') {
  const expectedRound = current.room.round;
  openDialog({ title, content: [element('p', {}, message)], label, style,
    onSubmit: async () => {
      if (current.room.round !== expectedRound) throw new Error('The round changed. Close this dialog and review the room.');
      const result = await act(action, data, report);
      if (result) {
        dialog.close();
        document.querySelector('#room-heading')?.focus();
      }
    }
  });
}

function editProfile(room) {
  const waiting = room.status === 'waiting';
  const member = room.members.find(({ id }) => id === room.me.id);
  const fields = [wishlistField(room.me.wishlist)];
  if (waiting) fields.unshift(field('Your name', 'name', { value: member.name, required: true, maxlength: 60 }));
  const round = room.round;
  openDialog({
    title: waiting ? 'Edit your details' : 'Edit wishlist', content: fields, label: 'Save changes',
    onSubmit: async (details) => {
      if (current.room.round !== round) throw new Error('The round changed. Close this dialog and review the room.');
      if (await act('profile', details, 'Your details were saved.')) {
        dialog.close();
        document.querySelector('#room-heading')?.focus();
      }
    }
  });
}

function renewRecovery() {
  const key = requestKey();
  openDialog({
    title: 'Replace your recovery code?',
    content: [element('p', {}, 'Your previous code will stop working. Save the new code somewhere private.')],
    label: 'Replace code',
    onSubmit: async () => {
      const result = await act('renew-recovery', { requestKey: key });
      if (result) openRecoveryCode(result.recoveryCode);
    }
  });
}

function participantList(room) {
  const list = element('ul', { class: 'participant-list' });
  for (const member of room.members) {
    const isMe = member.id === room.me.id;
    const label = element('div', { class: 'member-label' }, element('strong', {}, member.name),
      ...(member.host ? [element('span', { class: 'tag' }, 'Host')] : []),
      ...(isMe ? [element('span', { class: 'tag' }, 'You')] : []));
    list.append(element('li', {},
      element('span', { class: 'avatar', 'aria-hidden': 'true' }, Array.from(member.name)[0].toUpperCase()),
      label,
      element('span', { class: 'ready-label' + (member.ready ? ' is-ready' : '') }, member.ready ? 'Ready' : 'Not ready')
    ));
  }
  return list;
}

function choiceName(room, member) {
  const duplicateNames = room.members.filter(({ name }) => name === member.name).length > 1;
  return duplicateNames ? member.name + ' · ' + member.id.slice(0, 4) : member.name;
}

function partnerPanel(room) {
  const others = room.members.filter(({ id }) => id !== room.me.id);
  const options = others.map((member) => {
    const { id } = member;
    const hostExcluded = room.me.hostExclusions?.includes(id);
    const input = element('input', { id: 'partner-' + id, type: 'checkbox', checked: room.me.exclusions.includes(id) });
    input.addEventListener('change', async () => {
      if (pending) {
        input.checked = !input.checked;
        return;
      }
      const ids = new Set(current.room.me.exclusions);
      if (input.checked) ids.add(id);
      else ids.delete(id);
      if (!(await act('exclusions', { ids: [...ids] }))) {
        input.checked = current?.room.me.exclusions.includes(id) || false;
      }
    });
    return element('label', { class: 'partner-option' }, input, element('span', {}, choiceName(room, member)),
      ...(hostExcluded ? [element('span', { class: 'tag' }, 'Excluded by host')] : []));
  });
  return element('section', { class: 'card', 'aria-labelledby': 'partner-heading' },
    element('h2', { id: 'partner-heading' }, 'Partner exclusions'),
    element('p', {}, 'Select anyone you shouldn’t give a gift to or receive a gift from, such as your partner. If you select Alex, you won’t draw Alex, and Alex won’t draw you. Only one of you needs to make the selection.'),
    element('p', {}, 'Choose any number of people. The host can see your choices and add exclusions. You can edit your own choices until the draw starts.'),
    ...(options.length ? [element('div', { class: 'partner-options' }, options)] : [element('p', { class: 'muted' }, 'Partner options appear when someone else joins.')])
  );
}

function previousRecipientPanel(room) {
  const others = room.members.filter(({ id }) => id !== room.me.id);
  const previous = room.me.previousRecipientId ?? '';
  const select = element('select', { id: 'previous-recipient', disabled: !others.length },
    element('option', { value: '' }, 'None or not in this room'),
    others.map((person) => element('option', { value: person.id, selected: person.id === previous }, choiceName(room, person)))
  );
  select.addEventListener('change', async () => {
    if (!(await act('previous-recipient', { id: select.value || null }, 'Last year’s recipient was saved.'))) {
      select.value = current?.room.me.previousRecipientId ?? '';
    }
  });
  return element('section', { class: 'card', 'aria-labelledby': 'previous-recipient-heading' },
    element('h2', { id: 'previous-recipient-heading' }, 'Last year’s gift'),
    element('p', {}, 'Choose who you gave a gift to last year. You won’t draw that person again this year. They can still draw you unless you’re partners.'),
    element('div', { class: 'field' }, element('label', { for: 'previous-recipient' }, 'Last year’s recipient'), select)
  );
}

function editHostPartners(room, member) {
  const others = room.members.filter(({ id }) => id !== member.id);
  const original = new Set(member.hostExclusions);
  const options = others.map((person) => element('label', { class: 'partner-option' },
    element('input', { name: 'host-partner-' + person.id, type: 'checkbox', checked: original.has(person.id) }),
    element('span', {}, choiceName(room, person))
  ));
  openDialog({
    title: 'Manage partners for ' + member.name,
    content: [
      element('p', {}, 'These exclusions apply in both directions. Changing an exclusion marks both people as not ready.'),
      element('div', { class: 'partner-options host-partner-options' }, options)
    ],
    label: 'Save host exclusions',
    onSubmit: async (details) => {
      if (current.room.round !== room.round) throw new Error('The round changed. Close this dialog and review the room.');
      const add = [];
      const remove = [];
      for (const { id } of others) {
        const checked = Object.hasOwn(details, 'host-partner-' + id);
        if (checked && !original.has(id)) add.push(id);
        if (!checked && original.has(id)) remove.push(id);
      }
      if ((!add.length && !remove.length) || await act('host-exclusions', { id: member.id, add, remove }, 'Host exclusions were saved.')) {
        dialog.close();
        document.getElementById('host-partners-' + member.id)?.focus();
      }
    }
  });
}

function invitePanel(room) {
  const link = pageUrl({ join: room.inviteCode }).href;
  const copy = button('Copy invite link', () => copyText(link, copy), 'secondary', 'copy-invite');
  return element('section', { class: 'card invite-card' },
    element('h2', {}, 'Invite your group'),
    element('p', {}, room.joining ? 'Share this code or the invite link.' : 'Joining is paused. Reopen it in Manage room.'),
    element('div', { class: 'invite-row' }, element('code', {}, room.inviteCode), copy)
  );
}

function managePanel(room) {
  const waiting = room.status === 'waiting';
  const controls = [];
  if (waiting) {
    const resetAll = button('Reset everyone’s readiness', () => confirmAction('Reset readiness?',
      'Everyone will need to mark themselves ready again.', 'Reset readiness', 'reset-readiness',
      {}, 'primary', 'Everyone’s readiness was reset.'), 'secondary');
    controls.push(element('div', { class: 'manage-buttons' },
      button(room.joining ? 'Pause joining' : 'Resume joining',
        () => act('joining', { open: !room.joining }, room.joining ? 'Joining is paused.' : 'Joining is open.'), 'secondary', 'pause-joining'),
      button('Regenerate invite code', () => confirmAction('Regenerate the invite code?',
        'The old invite code and link will stop working. Current participants will keep their access.',
        'Regenerate code', 'invite', {}, 'primary', 'A new invite code is ready.')),
      resetAll
    ));
  } else {
    controls.push(element('p', {}, 'The draw is complete. These selections are locked for this round.'));
  }

  const listedNames = (ids) => room.members.filter(({ id }) => ids?.includes(id))
    .map((person) => choiceName(room, person)).join(', ') || 'None';
  controls.push(element('ul', { class: 'manage-list' }, room.members.map((member) => {
    const buttons = [];
    if (waiting && room.members.length > 1) {
      buttons.push(button('Manage partners', () => editHostPartners(room, member), 'secondary', 'host-partners-' + member.id));
    }
    if (waiting && !member.host) {
      buttons.push(
        button(member.ready ? 'Mark not ready' : 'Mark ready', () => act('host-ready',
          { id: member.id, ready: !member.ready }, member.name + (member.ready ? ' is not ready.' : ' is ready.')),
        'secondary', 'host-ready-' + member.id),
        button('Remove participant', () => confirmAction('Remove ' + member.name + '?',
          'This entry, its access, and selections involving it will be removed.',
          'Remove participant', 'remove', { id: member.id }, 'danger', 'The participant was removed.'), 'outline-danger')
      );
    }
    return element('li', {},
      element('div', {}, element('strong', {}, member.name + (member.host ? ' (host)' : '')),
        element('small', {}, 'Joined ' + new Date(member.joinedAt).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'medium' }) + ' · ' + member.id.slice(0, 4)),
        element('small', {}, 'Selected by this participant: ' + listedNames(member.exclusions)),
        element('small', {}, 'Excluded by the host: ' + listedNames(member.hostExclusions))),
      ...(buttons.length ? [element('div', { class: 'manage-buttons' }, buttons)] : [])
    );
  })));

  const destructive = [];
  if (!waiting) destructive.push(button('Reset draw', () => confirmAction('Reset this draw?',
    'Everyone’s current assignment will be cleared and readiness will reset. People may still remember a result they already saw.',
    'Reset draw', 'reset-draw', {}, 'danger', 'The draw was reset. Everyone needs to mark themselves ready again.'), 'outline-danger'));
  destructive.push(button('Delete room', () => confirmAction('Delete this room?',
    'This permanently removes the room, its participants and all results. The invite and recovery codes will stop working.',
    'Delete room', 'delete'), 'outline-danger'));
  return element('details', { id: 'manage-room', class: 'card management' },
    element('summary', {}, 'Manage room'), element('div', { class: 'manage-content' }, controls,
      element('div', { class: 'manage-buttons danger-zone' }, destructive))
  );
}

function renderRoom() {
  const room = current.room;
  const waiting = room.status === 'waiting';
  const me = room.members.find(({ id }) => id === room.me.id);
  const readyCount = room.members.filter(({ ready }) => ready).length;
  const manageOpen = roomPanel.querySelector('#manage-room')?.open;
  const focusId = document.activeElement?.id;

  const lead = element('div', { class: 'room-lead' },
    element('div', {}, element('p', { class: 'eyebrow' }, 'Room ' + room.id), element('h1', { id: 'room-heading', tabindex: '-1' }, waiting ? 'Your room' : 'The names are drawn'),
      element('p', {}, waiting ? readyCount + ' of ' + room.members.length + ' ready' : 'Round ' + room.round)),
    button('Home', () => { shownRecoveryCode = ''; goHome({ clearLast: true }); })
  );

  const sections = [];
  if (!waiting && room.recipient) {
    sections.push(element('section', { class: 'result card', 'aria-labelledby': 'recipient-heading' },
      element('p', { class: 'eyebrow' }, 'You’re shopping for'),
      element('h2', { id: 'recipient-heading' }, room.recipient.name),
      element('p', {}, 'This result is private to you.'),
      element('a', { class: 'button light', href: room.recipient.wishlist, target: '_blank', rel: 'noopener noreferrer' }, 'Open wishlist')
    ));
  }
  if (waiting && room.me.host) sections.push(invitePanel(room));

  const mainActions = [];
  if (waiting) {
    mainActions.push(button(me.ready ? 'Not ready' : 'I’m ready', () => act('ready', { ready: !me.ready }),
      me.ready ? 'secondary' : 'primary', 'ready-toggle'));
    if (room.me.host) {
      const start = button('Start draw', () => act('start'), 'primary', 'start-draw');
      start.disabled = room.members.length < 3 || readyCount !== room.members.length;
      mainActions.push(start);
    }
  }

  sections.push(element('div', { class: 'room-grid' },
    element('section', { class: 'card', 'aria-labelledby': 'participants-heading' },
      element('h2', { id: 'participants-heading' }, 'Participants'), participantList(room),
      ...(mainActions.length ? [element('div', { class: 'room-actions' }, mainActions)] : []),
      ...(waiting && room.me.host && room.members.length < 3 ? [element('p', { class: 'muted' }, 'Invite at least three people in total, including yourself, to start the draw.')] : [])
    ),
    waiting ? element('div', { class: 'preferences' }, partnerPanel(room), previousRecipientPanel(room)) :
      element('section', { class: 'card' }, element('h2', {}, 'Your wishlist'),
      element('p', {}, 'You can still update the wishlist your Secret Santa sees.'),
      button('Edit wishlist', () => editProfile(room), 'secondary', 'edit-wishlist'))
  ));

  const accountActions = [];
  if (waiting) accountActions.push(button('Edit name or wishlist', () => editProfile(room), 'secondary', 'edit-profile'));
  accountActions.push(shownRecoveryCode
    ? button('View recovery code', () => openRecoveryCode(shownRecoveryCode), 'secondary', 'recovery-settings')
    : button('Replace recovery code', renewRecovery, 'secondary', 'recovery-settings'));
  sections.push(element('section', { class: 'card account-details' }, element('h2', {}, 'Your details'),
    element('div', { class: 'manage-buttons' }, accountActions)));
  if (room.me.host) sections.push(managePanel(room));
  roomPanel.replaceChildren(lead, ...sections);
  if (manageOpen && room.me.host) roomPanel.querySelector('#manage-room').open = true;
  if (focusId && !dialog.open) document.getElementById(focusId)?.focus();
}

async function refreshRoom() {
  if (!current || pending || refreshing || document.hidden) return;
  refreshing = true;
  const { room, token } = current;
  const at = navigation;
  try {
    const { room: next } = await roomRequest(room.id, token);
    if (navigation !== at || pending || next.revision <= current.room.revision) return;
    showRoom(next, token);
  } catch (error) {
    if (navigation !== at || pending) return;
    if (['ROOM_GONE', 'SESSION_ENDED'].includes(error.code)) endSession(error);
  } finally {
    refreshing = false;
  }
}
setInterval(refreshRoom, 7000);
document.addEventListener('visibilitychange', refreshRoom);

renderSaved();
const parameters = new URLSearchParams(location.search);
const invite = parameters.get('join');
const selectedRoom = parameters.get('room');
if (invite) {
  const id = invite.toUpperCase().replace(/[\s-]/g, '').slice(0, 8);
  if (saved.rooms[id]) openSaved(id);
  else openEntry('join', invite);
} else if (selectedRoom && saved.rooms[selectedRoom]) {
  openSaved(selectedRoom);
} else if (!selectedRoom && saved.last && saved.rooms[saved.last]) {
  openSaved(saved.last);
}

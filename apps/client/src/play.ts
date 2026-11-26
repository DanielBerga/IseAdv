import { Client, CloseCode, type Room } from '@colyseus/sdk';
import {
  CONTINENT_ROOM_NAME,
  INITIAL_REGION_BY_RACE,
  MAX_ACCOUNT_CHARACTERS,
  RACE_LABELS,
  RARE_RACE,
  continentSectorName,
  parseEmail,
  parseLoginIdentifier,
  parseNickname,
  parsePassword,
  parseProfileToken,
  parseRace,
  type AuthAccountView,
  type ChatMessage,
  type JoinOptions,
  type PlayableRaceId,
  type RegionState,
} from '@isekai/shared';
import { createRegionScene } from './scene';
import { createMovementInput } from './input';
import { attachContinentTools } from './continent-tools';
import { regionRevision, region } from './content';
import './style.css';

function element<T extends HTMLElement>(id: string): T {
  const result = document.getElementById(id);
  if (!result) throw new Error(`Elemento ausente: ${id}`);
  return result as T;
}

function serverBaseUrl(): string {
  const configured = import.meta.env.VITE_SERVER_URL;
  return configured === 'same-origin' ? location.origin : configured || 'http://127.0.0.1:2567';
}

const ACCOUNT_KEY = 'isekai:account';

const loginScreen = element('login-screen');
const closeLoginOverlay = element<HTMLButtonElement>('close-login-overlay');
const toggleAccountModal = element<HTMLButtonElement>('toggle-account-modal');
const authGuestView = element('auth-guest-view');
const authUserView = element('auth-user-view');
const tabLogin = element<HTMLButtonElement>('tab-login');
const tabRegister = element<HTMLButtonElement>('tab-register');
const loginForm = element<HTMLFormElement>('login-form');
const loginEmail = element<HTMLInputElement>('login-email');
const loginPassword = element<HTMLInputElement>('login-password');
const keepConnected = element<HTMLInputElement>('keep-connected');
const forgotPasswordLink = element<HTMLButtonElement>('forgot-password-link');
const loginSubmit = element<HTMLButtonElement>('login-submit');
const registerForm = element<HTMLFormElement>('register-form');
const registerEmail = element<HTMLInputElement>('register-email');
const registerPassword = element<HTMLInputElement>('register-password');
const registerNickname = element<HTMLInputElement>('register-nickname');
const registerRace = element<HTMLSelectElement>('register-race');
const registerSubmit = element<HTMLButtonElement>('register-submit');
const authFeedback = element('auth-feedback');
const socialGoogle = element<HTMLButtonElement>('social-google');
const socialDiscord = element<HTMLButtonElement>('social-discord');
const continueGuest = element<HTMLButtonElement>('continue-guest');
const backToLogin = element<HTMLButtonElement>('back-to-login');
const accountEmail = element('account-email');
const accountCharacter = element('account-character');
const accountResonance = element('account-resonance');
const accountCharacters = element('account-characters');
const characterCreateForm = element<HTMLFormElement>('character-create-form');
const characterNickname = element<HTMLInputElement>('character-nickname');
const characterRace = element<HTMLSelectElement>('character-race');
const characterCreateSubmit = element<HTMLButtonElement>('character-create-submit');
const characterFeedback = element('character-feedback');
const logoutButton = element<HTMLButtonElement>('logout-button');

const playControls = element('play-controls');
const playForm = element<HTMLFormElement>('play-form');
const guestEntryFields = element('guest-entry-fields');
const guestNickname = element<HTMLInputElement>('guest-nickname');
const joinButton = element<HTMLButtonElement>('join-game');
const leaveButton = element<HTMLButtonElement>('leave-game');
const status = element('status');
const worldConnectionStatus = element('world-connection-status');
const errorBox = element('error');
const visitors = element('visitors');
const count = element('count');
const graphics = element('graphics');
const chatText = element<HTMLInputElement>('chat-text');
const chatSend = element<HTMLButtonElement>('chat-send');
const chatMessages = element('chat-messages');
const socialDrawer = element('social-drawer');
const toggleSocialDrawer = element<HTMLButtonElement>('toggle-social-drawer');
const adventureHud = element('adventure-hud');
const toggleMissionHud = element<HTMLButtonElement>('toggle-mission-hud');
const closeAdventureHud = element<HTMLButtonElement>('close-adventure-hud');
const sceneCanvas = element<HTMLCanvasElement>('scene');

let account: AuthAccountView | undefined;
let room: Room<RegionState> | undefined;
let online = false;
let connecting = false;
let characterBusy = false;
let overlayOpen = true;
let guestPromptOpen = false;
let lastSavedState: boolean | undefined;
let lastCharSignature = '';
let rosterSignature = '';
let view: ReturnType<typeof createRegionScene> | undefined;
let actionSequence = 0;
let localDashReady = 0;

function setStatusText(message: string): void {
  status.textContent = message;
  worldConnectionStatus.textContent = message;
}

function saveAccountToken(profileToken: string): void {
  const serialized = JSON.stringify({ profileToken });
  try {
    if (keepConnected.checked) {
      localStorage.setItem(ACCOUNT_KEY, serialized);
      sessionStorage.removeItem(ACCOUNT_KEY);
    } else {
      sessionStorage.setItem(ACCOUNT_KEY, serialized);
      localStorage.removeItem(ACCOUNT_KEY);
    }
  } catch { }
}

function loadAccountToken(): string | undefined {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY) ?? sessionStorage.getItem(ACCOUNT_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { profileToken?: unknown };
    return parseProfileToken(parsed.profileToken);
  } catch { return undefined; }
}

function clearAccountToken(): void {
  try {
    localStorage.removeItem(ACCOUNT_KEY);
    sessionStorage.removeItem(ACCOUNT_KEY);
  } catch { }
}

function resetParallax(): void {
  loginScreen.style.setProperty('--px', '0');
  loginScreen.style.setProperty('--py', '0');
}

function syncOverlayVisibility(): void {
  const showOverlay = !room || overlayOpen;
  loginScreen.hidden = !showOverlay;
  closeLoginOverlay.hidden = !room;
  if (!showOverlay) resetParallax();
}

loginScreen.addEventListener('pointermove', e => {
  if (loginScreen.hidden) return;
  const px = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
  const py = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  loginScreen.style.setProperty('--px', px.toFixed(3));
  loginScreen.style.setProperty('--py', py.toFixed(3));
});
loginScreen.addEventListener('pointerleave', resetParallax);

function setOverlayOpen(open: boolean): void {
  overlayOpen = open;
  syncOverlayVisibility();
}

function setAuthFeedback(message: string, isError = false): void {
  authFeedback.textContent = message;
  authFeedback.classList.toggle('is-error', isError);
}

function switchAuthTab(mode: 'login' | 'register'): void {
  const isLogin = mode === 'login';
  loginForm.hidden = !isLogin;
  registerForm.hidden = isLogin;
  tabLogin.setAttribute('aria-selected', String(isLogin));
  tabRegister.setAttribute('aria-selected', String(!isLogin));
  tabLogin.classList.toggle('tab-active', isLogin);
  tabRegister.classList.toggle('tab-active', !isLogin);
  setAuthFeedback('');
}

function setCharacterFeedback(message: string, isError = false): void {
  characterFeedback.textContent = message;
  characterFeedback.classList.toggle('is-error', isError);
}

function renderCharacterSummary(): void {
  if (!account) return;
  const active = account.activeCharacter;
  accountCharacter.textContent = `${active.nickname} (${RACE_LABELS[active.race]} · ${INITIAL_REGION_BY_RACE[active.race]}) · Etapa ${active.quest} · Retornos ${active.returns}`;
  accountResonance.textContent = `Ressonância da Conta: Nível ${account.resonanceLevel} · Raça Rara (Draconiano): ${account.rareRaceUnlocked ? 'Desbloqueada' : 'Bloqueada (etapa 4)'}`;
  const rareOption = characterRace.querySelector<HTMLOptionElement>(`option[value="${RARE_RACE}"]`);
  if (rareOption) {
    rareOption.disabled = !account.rareRaceUnlocked;
    rareOption.textContent = account.rareRaceUnlocked
      ? 'Raça: Draconiano (Rara)'
      : 'Raça Rara: Draconiano (Conclua a etapa 4)';
  }
  if (!account.rareRaceUnlocked && characterRace.value === RARE_RACE) characterRace.value = 'humano';
  characterCreateForm.hidden = account.characters.length >= MAX_ACCOUNT_CHARACTERS;
  accountCharacters.replaceChildren(...account.characters.map(char => {
    const item = document.createElement('li');
    item.className = 'character-item';
    const isActive = char.id === active.id;
    const label = document.createElement('span');
    label.textContent = `${char.nickname} (${RACE_LABELS[char.race]} · ${INITIAL_REGION_BY_RACE[char.race]})${isActive ? ' (ativo)' : ''} · Etapa ${char.quest} · Retornos ${char.returns}`;
    item.append(label);
    const actions = document.createElement('span');
    actions.className = 'character-actions';
    if (!isActive) {
      const selectBtn = document.createElement('button');
      selectBtn.type = 'button';
      selectBtn.className = 'secondary char-btn';
      selectBtn.dataset.selectChar = char.id;
      selectBtn.disabled = characterBusy;
      selectBtn.textContent = 'Selecionar';
      actions.append(selectBtn);
    }
    if (account!.characters.length > 1) {
      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'secondary char-btn';
      deleteBtn.dataset.deleteChar = char.id;
      deleteBtn.disabled = characterBusy;
      deleteBtn.textContent = 'Excluir';
      actions.append(deleteBtn);
    }
    if (actions.childElementCount) item.append(actions);
    return item;
  }));
}

function renderAccountUI(): void {
  if (account) {
    authGuestView.hidden = true;
    authUserView.hidden = false;
    playControls.hidden = !!room;
    guestEntryFields.hidden = true;
    backToLogin.hidden = true;
    accountEmail.textContent = account.email;
    renderCharacterSummary();
    joinButton.textContent = `Entrar no Continente como ${account.activeCharacter.nickname}`;
  } else {
    authUserView.hidden = true;
    authGuestView.hidden = guestPromptOpen;
    playControls.hidden = !guestPromptOpen || !!room;
    guestEntryFields.hidden = false;
    backToLogin.hidden = false;
    joinButton.textContent = 'Entrar como visitante';
  }
  joinButton.hidden = !!room;
  leaveButton.hidden = !room;
  syncOverlayVisibility();
}

function applyAuthenticatedAccount(data: AuthAccountView): void {
  account = data;
  guestPromptOpen = false;
  saveAccountToken(data.profileToken);
  loginPassword.value = '';
  registerPassword.value = '';
  lastCharSignature = '';
  setAuthFeedback('');
  setCharacterFeedback('');
  renderAccountUI();
  if (room && online) {
    room.send('claim', data.profileToken);
    setStatusText(`Conta vinculada (${data.activeCharacter.nickname}) · progresso transferido`);
    setOverlayOpen(false);
    element<HTMLCanvasElement>('scene').focus();
  }
}

tabLogin.addEventListener('click', () => switchAuthTab('login'));
tabRegister.addEventListener('click', () => switchAuthTab('register'));

forgotPasswordLink.addEventListener('click', () => {
  setAuthFeedback('Servidor local provisório sem envio de e-mail externo. Crie uma nova conta ou ajuste artifacts/profiles.json.');
});

function handleSocialStub(provider: string): void {
  setAuthFeedback(`Login social com ${provider} será ativado na próxima etapa. Use e-mail/usuário e senha ou entre como visitante.`);
}
socialGoogle.addEventListener('click', () => handleSocialStub('Google'));
socialDiscord.addEventListener('click', () => handleSocialStub('Discord'));

continueGuest.addEventListener('click', () => {
  errorBox.hidden = true;
  setAuthFeedback('');
  guestPromptOpen = true;
  if (!guestNickname.value.trim()) guestNickname.value = 'Viajante';
  renderAccountUI();
  guestNickname.focus();
  guestNickname.select();
});

backToLogin.addEventListener('click', () => {
  errorBox.hidden = true;
  guestPromptOpen = false;
  renderAccountUI();
});

toggleAccountModal.addEventListener('click', () => {
  setOverlayOpen(!room || !overlayOpen);
});
closeLoginOverlay.addEventListener('click', () => {
  if (!room) return;
  setOverlayOpen(false);
  element<HTMLCanvasElement>('scene').focus();
});

async function postAuth(
  path: '/auth/login' | '/auth/register' | '/auth/characters' | '/auth/characters/select' | '/auth/characters/delete',
  payload: Record<string, unknown>,
  token?: string,
): Promise<AuthAccountView> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${serverBaseUrl()}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({})) as Partial<AuthAccountView> & { error?: string };
  if (!response.ok) throw new Error(data.error || 'Falha na solicitação.');
  return data as AuthAccountView;
}

async function runCharacterAction(task: (current: AuthAccountView) => Promise<AuthAccountView>): Promise<boolean> {
  if (!account || characterBusy) return false;
  characterBusy = true;
  characterCreateSubmit.disabled = true;
  setCharacterFeedback('');
  renderCharacterSummary();
  const prevCharId = account.activeCharacter.id;
  try {
    const updated = await task(account);
    account = updated;
    saveAccountToken(updated.profileToken);
    lastCharSignature = '';
    renderAccountUI();
    if (room && prevCharId !== updated.activeCharacter.id) {
      movement.clear();
      await room.leave().catch(() => {});
      await enterAdventure();
    }
    return true;
  } catch (err) {
    setCharacterFeedback(err instanceof Error ? err.message : 'Falha ao atualizar personagem.', true);
    return false;
  } finally {
    characterBusy = false;
    characterCreateSubmit.disabled = false;
    renderCharacterSummary();
  }
}

characterCreateForm.addEventListener('submit', async e => {
  e.preventDefault();
  setCharacterFeedback('');
  let nick: string;
  let race: PlayableRaceId;
  try { nick = parseNickname(characterNickname.value); }
  catch (err) { setCharacterFeedback((err as Error).message, true); characterNickname.focus(); return; }
  try { race = parseRace(characterRace.value); }
  catch (err) { setCharacterFeedback((err as Error).message, true); characterRace.focus(); return; }
  const ok = await runCharacterAction(current => postAuth('/auth/characters', { nickname: nick, race }, current.profileToken));
  if (ok) {
    characterNickname.value = '';
    characterRace.value = 'humano';
  }
});

accountCharacters.addEventListener('click', e => {
  const button = (e.target as HTMLElement).closest('button');
  if (!button) return;
  const selectId = button.dataset.selectChar;
  if (selectId) {
    void runCharacterAction(current => postAuth('/auth/characters/select', { characterId: selectId }, current.profileToken));
    return;
  }
  const deleteId = button.dataset.deleteChar;
  if (deleteId) {
    void runCharacterAction(current => postAuth('/auth/characters/delete', { characterId: deleteId }, current.profileToken));
  }
});

loginForm.addEventListener('submit', async e => {
  e.preventDefault();
  setAuthFeedback('');
  let identifier: string;
  let password: string;
  try { identifier = parseLoginIdentifier(loginEmail.value); }
  catch (err) { setAuthFeedback((err as Error).message, true); loginEmail.focus(); return; }
  try { password = parsePassword(loginPassword.value); }
  catch (err) { setAuthFeedback((err as Error).message, true); loginPassword.focus(); return; }
  loginSubmit.disabled = true;
  try {
    const logged = await postAuth('/auth/login', { email: identifier, password });
    applyAuthenticatedAccount(logged);
    if (!room) await enterAdventure();
  } catch (err) {
    setAuthFeedback(err instanceof Error ? err.message : 'Falha ao entrar.', true);
  } finally {
    loginSubmit.disabled = false;
  }
});

registerForm.addEventListener('submit', async e => {
  e.preventDefault();
  setAuthFeedback('');
  let email: string;
  let password: string;
  let nickname: string;
  try { email = parseEmail(registerEmail.value); }
  catch (err) { setAuthFeedback((err as Error).message, true); registerEmail.focus(); return; }
  try { password = parsePassword(registerPassword.value); }
  catch (err) { setAuthFeedback((err as Error).message, true); registerPassword.focus(); return; }
  try { nickname = parseNickname(registerNickname.value); }
  catch (err) { setAuthFeedback((err as Error).message, true); registerNickname.focus(); return; }
  let race: PlayableRaceId;
  try { race = parseRace(registerRace.value); }
  catch (err) { setAuthFeedback((err as Error).message, true); registerRace.focus(); return; }
  registerSubmit.disabled = true;
  try {
    const created = await postAuth('/auth/register', { email, password, nickname, race });
    applyAuthenticatedAccount(created);
    if (!room) await enterAdventure();
  } catch (err) {
    setAuthFeedback(err instanceof Error ? err.message : 'Falha ao criar conta.', true);
  } finally {
    registerSubmit.disabled = false;
  }
});

logoutButton.addEventListener('click', async () => {
  clearAccountToken();
  account = undefined;
  guestPromptOpen = false;
  lastCharSignature = '';
  setCharacterFeedback('');
  renderAccountUI();
  if (room) {
    movement.clear();
    await room.leave().catch(() => {});
  } else {
    setStatusText('Você saiu da conta.');
  }
});

async function restoreSession(): Promise<void> {
  const token = loadAccountToken();
  if (!token) return;
  try {
    const res = await fetch(`${serverBaseUrl()}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      account = await res.json() as AuthAccountView;
      saveAccountToken(account.profileToken);
      renderAccountUI();
      return;
    }
    if (res.status === 401) clearAccountToken();
  } catch {
    // Servidor local pode ainda estar iniciando.
  }
}

let continentTools: ReturnType<typeof attachContinentTools> | undefined;

const movement = createMovementInput(element<HTMLCanvasElement>('scene'), () => view?.forward() ?? { x: 0, z: 1 }, input => {
  if (room && online) { view?.noteInput(input); room.send('move', input); }
}, {
  dashAllowed() {
    const own = room?.state?.visitors?.get(room.sessionId);
    if (!online || !own || !region.adventure || performance.now() < localDashReady || own.dashReadyAt > room!.state.serverTime) return false;
    localDashReady = performance.now() + region.adventure.tuning.dashCooldownMs;
    return true;
  },
  action(kind) {
    const own = room?.state?.visitors?.get(room.sessionId);
    if (!online || !own || !region.adventure) return;
    const adv = region.adventure;
    const objectId = Math.hypot(own.x - adv.discovery.x, own.z - adv.discovery.z) <= 3 ? adv.discovery.id : adv.hub.id;
    room!.send('action', { seq: actionSequence++, kind, objectId, ...(view?.forward() ?? { x: 0, z: 1 }) });
  },
  speedMultiplier: () => continentTools?.speedMultiplier() ?? 1,
  onSpeedShortcut: tier => continentTools?.onSpeedShortcut(tier),
  onJump: () => view?.triggerJump(),
  isFlightActive: () => view?.isFlightEnabled() ?? false,
  interceptMove: (x, z, speed) => continentTools?.interceptMove(x, z, speed) ?? false,
});

try {
  view = createRegionScene(sceneCanvas, rendered => {
    element('rendered').textContent = `${rendered} ${rendered === 1 ? 'personagem' : 'personagens'} na cena`;
  }, (message, failed) => {
    element('content-status').textContent = message;
    element<HTMLButtonElement>('retry-content').hidden = !failed;
  });
  continentTools = attachContinentTools(sceneCanvas.parentElement!, sceneCanvas, view, () => ({ room, online }));
  view.setVerticalControls(() => {
    const v = movement.verticalInput();
    const base = continentTools?.speedMultiplier() ?? 1;
    const speedTier = movement.isShiftHeld() ? (base < 25 ? 25 : 80) : base;
    return { ...v, speedTier };
  });
  element('retry-content').addEventListener('click', () => { void view?.loadObjects(); });
  graphics.textContent = 'WebGL 2 · resolução interna até 1280×720';
} catch (err) {
  movement.dispose();
  view?.dispose();
  joinButton.disabled = true;
  graphics.textContent = 'Renderização indisponível';
  errorBox.textContent = (err as Error).message;
  errorBox.hidden = false;
}

function showError(message: string): void {
  errorBox.textContent = message;
  errorBox.hidden = false;
}

function resetWorldUI(message: string): void {
  room = undefined;
  online = false;
  lastSavedState = undefined;
  localDashReady = 0;
  chatText.disabled = chatSend.disabled = true;
  movement.clear();
  rosterSignature = '';
  view?.clear();
  visitors.replaceChildren();
  count.textContent = '0';
  guestNickname.disabled = false;
  joinButton.disabled = false;
  leaveButton.disabled = false;
  setStatusText(message);
  element('position').textContent = 'Posição: —';
  setOverlayOpen(true);
  renderAccountUI();
}

function present(active: Room<RegionState>): void {
  if (room !== active || !active.state?.visitors) return;
  if (active.state.regionRevision && (active.state.regionRevision !== regionRevision || active.state.regionId !== region.id)) {
    movement.clear();
    online = false;
    showError('Conteúdo do cliente e servidor diferente. Reconstrua e recarregue a página.');
    void active.leave();
    return;
  }
  const signature = [...active.state.visitors].map(([id, value]) => `${id}:${value.nickname}:${value.race}:${value.connected}:${value.saved}`).join('|');
  if (signature !== rosterSignature) {
    const rows: HTMLLIElement[] = [];
    active.state.visitors.forEach((visitor, id) => {
      const item = document.createElement('li');
      const raceLabel = RACE_LABELS[visitor.race as PlayableRaceId] ?? 'Humano';
      const selfTag = id === active.sessionId ? ' (você)' : '';
      const modeTag = visitor.saved ? ' · conta' : ' · visitante';
      item.textContent = `${visitor.nickname} (${raceLabel})${selfTag}${modeTag}${visitor.connected ? '' : ' · reconectando'}`;
      rows.push(item);
    });
    visitors.replaceChildren(...rows);
    count.textContent = String(rows.length);
    rosterSignature = signature;
  }
  view?.sync(active.state, active.sessionId);
  const own = active.state.visitors.get(active.sessionId);
  if (online && own) {
    if (own.saved !== lastSavedState) {
      lastSavedState = own.saved;
      setStatusText(own.saved ? `Conectado · conta salva (${own.nickname})` : 'Conectado · visitante temporário');
    }
    if (account && own.saved) {
      const charSig = `${own.quest}:${own.returns}:${own.nickname}:${own.race}`;
      if (charSig !== lastCharSignature) {
        lastCharSignature = charSig;
        account.activeCharacter.quest = own.quest;
        account.activeCharacter.returns = own.returns;
        account.activeCharacter.nickname = own.nickname;
        account.activeCharacter.race = (own.race in RACE_LABELS ? own.race : account.activeCharacter.race) as PlayableRaceId;
        const listed = account.characters.find(c => c.id === account!.activeCharacter.id);
        if (listed) Object.assign(listed, account.activeCharacter);
        if (own.quest >= 4) account.rareRaceUnlocked = true;
        account.resonanceLevel = account.characters.filter(c => c.quest >= 4).length;
        renderCharacterSummary();
      }
    }
  }
  element('position').textContent = own ? `${continentSectorName(own.x, own.z)} · x ${own.x.toFixed(1)} · z ${own.z.toFixed(1)}` : 'Posição: —';
}

async function enterAdventure(): Promise<void> {
  if (connecting || room || !view) return;
  errorBox.hidden = true;
  let options: JoinOptions;
  try {
    if (account) {
      options = { nickname: parseNickname(account.activeCharacter.nickname), profileToken: account.profileToken };
    } else {
      options = { nickname: parseNickname(guestNickname.value) };
    }
  } catch (err) {
    showError((err as Error).message);
    if (!account) guestNickname.focus();
    return;
  }

  connecting = true;
  joinButton.disabled = guestNickname.disabled = true;
  setStatusText('Entrando no Continente dos Ecos…');
  try {
    const client = new Client(serverBaseUrl());
    const active = await client.joinOrCreate<RegionState>(CONTINENT_ROOM_NAME, options);
    active.reconnection.minUptime = 0;
    active.reconnection.minDelay = 250;
    active.reconnection.maxDelay = 1000;
    active.reconnection.maxRetries = 12;
    room = active;
    online = true;
    chatText.disabled = chatSend.disabled = false;
    chatMessages.replaceChildren();
    setOverlayOpen(false);
    renderAccountUI();
    setStatusText(account ? `Conectado · conta salva (${account.activeCharacter.nickname})` : 'Conectado · visitante temporário');

    active.onMessage<ChatMessage>('chat', message => {
      if (room !== active) return;
      const item = document.createElement('li');
      item.textContent = `${message.nickname}: ${message.text}`;
      chatMessages.append(item);
      while (chatMessages.childElementCount > 40) chatMessages.firstElementChild?.remove();
      chatMessages.scrollTop = chatMessages.scrollHeight;
    });
    active.onMessage<string>('notice', message => {
      if (room === active) element('adventure-notice').textContent = message;
    });
    active.onMessage<{ kind: string; x: number; z: number }>('eval-ack', payload => {
      if (room === active && payload?.kind === 'teleport') view?.snapTo(payload.x, payload.z);
    });
    active.onDrop(() => {
      if (room !== active) return;
      online = false;
      movement.clear();
      chatText.disabled = chatSend.disabled = true;
      view?.resetPrediction();
      setStatusText(`Conexão interrompida. Reconectando por até ${active.state?.reconnectSeconds ?? 8} s…`);
    });
    active.onReconnect(() => {
      if (room !== active) return;
      view?.resetPrediction();
      online = true;
      movement.clear();
      chatText.disabled = chatSend.disabled = false;
      setStatusText(account ? `Reconectado (${account.activeCharacter.nickname})` : 'Reconectado');
      errorBox.hidden = true;
    });
    active.onStateChange(() => present(active));
    active.onError((code, message) => {
      if (room === active) showError(`Erro ${code}: ${message || 'falha na conexão'}`);
    });
    active.onLeave(code => {
      if (room !== active) return;
      resetWorldUI(code === CloseCode.FAILED_TO_RECONNECT
        ? 'Reconexão expirada. Entre novamente.'
        : 'Você saiu da região.');
    });
    present(active);
    element<HTMLCanvasElement>('scene').focus();
  } catch (err) {
    resetWorldUI('Não conectado.');
    const message = err instanceof Error ? err.message : String(err);
    showError(/full|locked|maxClients|seat/i.test(message)
      ? 'Região cheia no momento. Tente novamente em instantes.'
      : `Não foi possível conectar ao servidor. ${message}`);
  } finally {
    connecting = false;
  }
}

playForm.addEventListener('submit', e => { e.preventDefault(); void enterAdventure(); });

leaveButton.addEventListener('click', async () => {
  const active = room;
  if (!active) return;
  movement.clear();
  leaveButton.disabled = true;
  setStatusText('Saindo…');
  try { await active.leave(); }
  catch (err) { showError(`Falha ao sair: ${String(err)}`); leaveButton.disabled = false; }
});

element<HTMLFormElement>('chat-form').addEventListener('submit', e => {
  e.preventDefault();
  if (!room || !online || !chatText.value.trim()) return;
  room.send('chat', chatText.value);
  chatText.value = '';
});

let socialOpen = false;
let missionHudVisible = true;

function setSocialOpen(open: boolean): void {
  socialOpen = open;
  socialDrawer.hidden = !open;
  toggleSocialDrawer.classList.toggle('is-on', open);
  if (!open && loginScreen.hidden) sceneCanvas.focus({ preventScroll: true });
}

function setMissionHudVisible(visible: boolean): void {
  missionHudVisible = visible;
  adventureHud.classList.toggle('is-collapsed', !visible);
  toggleMissionHud.classList.toggle('is-on', visible);
  if (loginScreen.hidden) sceneCanvas.focus({ preventScroll: true });
}

toggleSocialDrawer.addEventListener('click', () => setSocialOpen(!socialOpen));
toggleMissionHud.addEventListener('click', () => setMissionHudVisible(!missionHudVisible));
closeAdventureHud.addEventListener('click', () => setMissionHudVisible(false));
window.addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || !loginScreen.hidden) return;
  const active = document.activeElement;
  if (active && ['INPUT', 'SELECT', 'TEXTAREA'].includes(active.tagName)) return;
  if (e.code === 'KeyG') { e.preventDefault(); setSocialOpen(!socialOpen); }
  else if (e.code === 'KeyH') { e.preventDefault(); setMissionHudVisible(!missionHudVisible); }
});

renderAccountUI();
void restoreSession();

window.addEventListener('pagehide', () => { void room?.leave(); });
if (import.meta.hot) import.meta.hot.dispose(() => { continentTools?.dispose(); movement.dispose(); void room?.leave(); view?.dispose(); });

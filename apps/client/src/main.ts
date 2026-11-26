import { Client, CloseCode, type Room } from '@colyseus/sdk';
import { ROOM_NAME, ADVENTURE_ROOM_NAME, CONTINENT_ROOM_NAME, RACE_LABELS, continentSectorName, parseNickname, parseProfileToken, type ChatMessage, type JoinOptions, type PlayableRaceId, type RegionState } from '@isekai/shared';
import { createRegionScene } from './scene';
import { createMovementInput } from './input';
import { attachDiagnostics } from './diagnostics';
import { attachNetworkLab } from './network-lab';
import { regionRevision, regionKey, region } from './content';
import { attachContentDiagnostics } from './content-diagnostics';
import { attachContinentTools } from './continent-tools';
import './style.css';

function element<T extends HTMLElement>(id: string): T {
  const result = document.getElementById(id);
  if (!result) throw new Error(`Elemento ausente: ${id}`);
  return result as T;
}
const form = element<HTMLFormElement>('join-form');
const nickname = element<HTMLInputElement>('nickname');
const targetRoom = element<HTMLInputElement>('target-room');
const dropButton = element<HTMLButtonElement>('test-drop');
const accessKey = element<HTMLInputElement>('access-key');
const joinButton = element<HTMLButtonElement>('join');
const leaveButton = element<HTMLButtonElement>('leave');
const status = element('status');
const errorBox = element('error');
const visitors = element('visitors');
const events = element('events');
const roomId = element('room-id');
const sessionId = element('session-id');
const count = element('count');
const graphics = element('graphics');
const chatText = element<HTMLInputElement>('chat-text');
const chatSend = element<HTMLButtonElement>('chat-send');
const chatMessages = element('chat-messages');
const profileStatus = element('profile-status');
const saveProfileButton = element<HTMLButtonElement>('save-profile');
const clearProfileButton = element<HTMLButtonElement>('clear-profile');
const PROFILE_KEY = 'isekai:profile';
interface StoredProfile { token: string; nickname?: string }
function loadProfile(): StoredProfile | undefined {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { token?: unknown; nickname?: unknown };
    const token = parseProfileToken(parsed.token);
    if (!token) return undefined;
    return { token, ...(typeof parsed.nickname === 'string' && parsed.nickname.trim() ? { nickname: parsed.nickname.trim() } : {}) };
  } catch { return undefined; }
}
function saveProfile(profile: StoredProfile): void {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch { }
}
function removeProfile(): void {
  try { localStorage.removeItem(PROFILE_KEY); } catch { }
}
function ensureProfileToken(): string {
  const existing = loadProfile();
  if (existing) return existing.token;
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}
function syncProfileUI(): void {
  const active = loadProfile();
  profileStatus.textContent = active
    ? 'Conta local ativa · progresso salvo neste computador'
    : 'Modo: Visitante temporário (progresso apenas nesta sessão)';
  saveProfileButton.textContent = active
    ? 'Conta local vinculada'
    : 'Vincular conta local (salvar progresso)';
  saveProfileButton.disabled = !!active;
  clearProfileButton.hidden = !active;
}
const initialProfile = loadProfile();
if (initialProfile?.nickname && !nickname.value) nickname.value = initialProfile.nickname;
syncProfileUI();
saveProfileButton.addEventListener('click', () => {
  const token = ensureProfileToken();
  const nick = nickname.value.trim();
  saveProfile({ token, ...(nick ? { nickname: nick } : {}) });
  syncProfileUI();
  if (room && online) room.send('claim', token);
});
clearProfileButton.addEventListener('click', () => {
  removeProfile();
  syncProfileUI();
});
let online = false;
let lastSavedState: boolean | undefined;
let room: Room<RegionState> | undefined;
let connecting = false;
let view: ReturnType<typeof createRegionScene> | undefined;
let known = new Map<string, string>();
let rosterSignature = '';
let rttMs: number | null = null;
let rttSampleId = -1;
let pingId = 0;
const pendingPings = new Map<number, number>();
let diagnostics: ReturnType<typeof attachDiagnostics> | undefined;
let continentTools: ReturnType<typeof attachContinentTools> | undefined;
let actionSequence=0,localDashReady=0;
const movement = createMovementInput(element<HTMLCanvasElement>('scene'), () => view?.forward() ?? { x: 0, z: 1 }, input => {
  if (room && online) { view?.noteInput(input); room.send('move', input); }
}, { dashAllowed() {
  const own=room?.state?.visitors?.get(room.sessionId);
  if(!online||!own||!region.adventure||performance.now()<localDashReady||own.dashReadyAt>room!.state.serverTime)return false;
  localDashReady=performance.now()+region.adventure.tuning.dashCooldownMs;return true;
}, action(kind) {
  const own=room?.state?.visitors?.get(room.sessionId);if(!online||!own||!region.adventure)return;
  const a=region.adventure,objectId=Math.hypot(own.x-a.discovery.x,own.z-a.discovery.z)<=3?a.discovery.id:a.hub.id;
  room!.send('action',{seq:actionSequence++,kind,objectId,...(view?.forward()??{x:0,z:1})});
}, speedMultiplier: () => continentTools?.speedMultiplier() ?? 1, onSpeedShortcut: tier => continentTools?.onSpeedShortcut(tier), ...(regionKey === 'continent' ? { onJump: () => view?.triggerJump(), isFlightActive: () => view?.isFlightEnabled() ?? false } : {}), interceptMove: (x, z, speed) => continentTools?.interceptMove(x, z, speed) ?? false });
const regionSelect=element<HTMLSelectElement>('region-select');regionSelect.value=regionKey;
regionSelect.addEventListener('change',()=>{const url=new URL(location.href);url.searchParams.set('region',regionSelect.value);location.href=url.href;});
element('region-title').textContent=regionKey==='continent'?'Continente dos Ecos · Convergenia':regionKey==='adventure'?'Jardim do Eco':'Área técnica';
document.body.classList.toggle('adventure',regionKey==='adventure'||regionKey==='continent');
if (regionKey === 'technical') {
  element('region-intro').textContent = 'Área preservada de autoria e testes. Entre para conferir objetos, movimento e chat.';
  element('controls-hint').textContent = 'Clique na cena · WASD para mover · Arraste para girar · Roda para aproximar';
  element('prototype-footer').textContent = 'Área técnica preservada · Visitantes temporários · Sem poder ou desafio nesta região.';
}

function showError(message: string) { errorBox.textContent = message; errorBox.hidden = false; }
function event(message: string) {
  const item = document.createElement('li');
  item.textContent = message;
  events.prepend(item);
  while (events.childElementCount > 8) events.lastElementChild?.remove();
}
function reset(message: string) {
  room = undefined;
  online = false;
  lastSavedState = undefined;
  localDashReady=0;
  chatText.disabled = chatSend.disabled = true;
  dropButton.disabled = true;
  movement.clear();
  known.clear();
  rosterSignature = ''; rttMs = null; pendingPings.clear();
  view?.clear();
  visitors.replaceChildren();
  count.textContent = '0';
  roomId.textContent = sessionId.textContent = '—';
  nickname.disabled = joinButton.disabled = false;
  targetRoom.disabled = false;
  accessKey.disabled = false;
  leaveButton.hidden = true;
  leaveButton.disabled = false;
  status.textContent = message;
  element('position').textContent = 'Posição: —';
}
function present(active: Room<RegionState>) {
  // O handshake pode terminar antes do primeiro snapshot completo.
  if (room !== active || !active.state?.visitors) return;
  if (active.state.regionRevision && (active.state.regionRevision !== regionRevision || active.state.regionId !== region.id)) {
    movement.clear(); online = false;
    showError('Conteúdo do cliente e servidor diferente. Reconstrua ambos e recarregue a página antes de entrar.');
    void active.leave(); return;
  }
  const signature = [...active.state.visitors].map(([id, value]) => `${id}:${value.nickname}:${value.race}:${value.connected}:${value.saved}`).join('|');
  if (signature !== rosterSignature) {
    const next = new Map<string, string>();
    const rows: HTMLLIElement[] = [];
    active.state.visitors.forEach((visitor, id) => {
      next.set(id, visitor.nickname);
      if (!known.has(id)) event(`${visitor.nickname} entrou (${id}).`);
      const item = document.createElement('li');
      const raceLabel = RACE_LABELS[visitor.race as PlayableRaceId] ?? 'Humano';
      const tag = id === active.sessionId ? ` (você · claro${visitor.saved ? ' · conta salva' : ''})` : visitor.saved ? ' · conta' : '';
      item.textContent = `${visitor.nickname} (${raceLabel})${tag}${visitor.connected ? '' : ' · reconectando'} · ${id}`;
      rows.push(item);
    });
    for (const [id, name] of known) if (!next.has(id)) event(`${name} saiu (${id}).`);
    known = next;
    visitors.replaceChildren(...rows);
    count.textContent = String(next.size);
    rosterSignature = signature;
  }
  view?.sync(active.state, active.sessionId);
  const own = active.state.visitors.get(active.sessionId);
  if (online && own && own.saved !== lastSavedState) {
    lastSavedState = own.saved;
    status.textContent = own.saved ? 'Conectado · conta local salva' : 'Conectado · visitante temporário';
  }
  element('position').textContent = own ? `${regionKey === 'continent' ? `${continentSectorName(own.x, own.z)} · ` : ''}Servidor: x ${own.x.toFixed(2)} · z ${own.z.toFixed(2)}` : 'Posição: —';
}

try {
  const sceneCanvas = element<HTMLCanvasElement>('scene');
  view = createRegionScene(sceneCanvas, rendered => {
    element('rendered').textContent = `${rendered} ${rendered === 1 ? 'personagem' : 'personagens'} na cena`;
  }, (message, failed) => {
    element('content-status').textContent = message;
    element<HTMLButtonElement>('retry-content').hidden = !failed;
  });
  attachContentDiagnostics(view);
  if (regionKey === 'continent') {
    continentTools = attachContinentTools(sceneCanvas.parentElement!, sceneCanvas, view, () => ({ room, online }));
    view.setVerticalControls(() => {
      const v = movement.verticalInput();
      const base = continentTools?.speedMultiplier() ?? 1;
      const speedTier = movement.isShiftHeld() ? (base < 25 ? 25 : 80) : base;
      return { ...v, speedTier };
    });
  }
  element('retry-content').addEventListener('click', () => { void view?.loadObjects(); });
  graphics.textContent = 'WebGL 2 · resolução interna até 1280×720';
  diagnostics = attachDiagnostics(view, () => ({ roomId: room?.roomId ?? null, sessionId: room?.sessionId ?? null, online, rttMs }));
} catch (error) {
  movement.dispose();
  view?.dispose();
  joinButton.disabled = true;
  graphics.textContent = 'Renderização indisponível';
  showError((error as Error).message);
}

async function enterRegion() {
  if (connecting || room || !view) return;
  errorBox.hidden = true;
  let options: JoinOptions;
  const activeProfile = loadProfile();
  try { options = { nickname: parseNickname(nickname.value), accessKey: accessKey.value, ...(activeProfile ? { profileToken: activeProfile.token } : {}) }; }
  catch (error) { showError((error as Error).message); return; }
  if (activeProfile) saveProfile({ token: activeProfile.token, nickname: options.nickname });
  connecting = true;
  joinButton.disabled = nickname.disabled = true;
  targetRoom.disabled = true;
  accessKey.disabled = true;
  status.textContent = 'Conectando ao servidor local…';
  try {
    const configuredEndpoint = import.meta.env.VITE_SERVER_URL;
    const labProfile = element<HTMLSelectElement>('network-profile').value;
    const endpoint = import.meta.env.VITE_NETWORK_TESTS === 'true' ? `http://127.0.0.1:${3580 + Number(labProfile)}` : configuredEndpoint === 'same-origin' ? location.origin : configuredEndpoint || 'http://127.0.0.1:2567';
    const client = new Client(endpoint);
    const requestedRoom = targetRoom.value.trim();
    const active = requestedRoom
      ? await client.joinById<RegionState>(requestedRoom, options)
      : await client.joinOrCreate<RegionState>(regionKey === 'continent' ? CONTINENT_ROOM_NAME : regionKey === 'adventure' ? ADVENTURE_ROOM_NAME : ROOM_NAME, options);
    active.reconnection.minUptime = 0;
    active.reconnection.minDelay = 250;
    active.reconnection.maxDelay = 1000;
    active.reconnection.maxRetries = 12;
    room = active;
    online = true;
    chatText.disabled = chatSend.disabled = false;
    dropButton.disabled = false;
    chatMessages.replaceChildren();
    roomId.textContent = active.roomId;
    sessionId.textContent = active.sessionId;
    status.textContent = 'Conectado · visitante temporário';
    leaveButton.hidden = false;
    events.replaceChildren();
    active.onMessage<ChatMessage>('chat', message => {
      if (room !== active) return;
      const item = document.createElement('li');
      item.textContent = `${message.nickname}: ${message.text}`;
      chatMessages.append(item);
      while (chatMessages.childElementCount > 40) chatMessages.firstElementChild?.remove();
      chatMessages.scrollTop = chatMessages.scrollHeight;
    });
    active.onMessage<string>('notice', message => { if (room === active) { if(region.adventure) element('adventure-notice').textContent=message;else showError(message); } });
    active.onMessage<{ kind: string; x: number; z: number }>('eval-ack', payload => { if (room === active && payload?.kind === 'teleport') view?.snapTo(payload.x, payload.z); });
    active.onMessage<number>('pong', id => {
      const sent = pendingPings.get(id);
      if (sent !== undefined) { rttMs = performance.now() - sent; rttSampleId = id; pendingPings.delete(id); }
    });
    active.onDrop(() => {
      if (room !== active) return;
      online = false; movement.clear(); chatText.disabled = chatSend.disabled = true;
      view?.resetPrediction();
      movement.setAutomation();
      rttMs = null; pendingPings.clear();
      dropButton.disabled = true;
      status.textContent = `Conexão interrompida. Reconectando por até ${active.state?.reconnectSeconds ?? 8} s…`;
    });
    active.onReconnect(() => {
      if (room !== active) return;
      view?.resetPrediction(); online = true; movement.clear(); chatText.disabled = chatSend.disabled = false;
      dropButton.disabled = false;
      status.textContent = 'Reconectado · mesma sessão restaurada';
      errorBox.hidden = true;
    });
    active.onStateChange(() => present(active));
    active.onError((code, message) => {
      if (room === active) showError(`Erro ${code}: ${message || 'falha na conexão'}`);
    });
    active.onLeave(code => {
      if (room !== active) return;
      event(`Sessão encerrada (${code}).`);
      reset(code === CloseCode.FAILED_TO_RECONNECT
        ? 'Reconexão expirada. Entre novamente para criar uma nova sessão.'
        : 'Desconectado. Você pode entrar com uma nova sessão.');
    });
    present(active);
    element<HTMLCanvasElement>('scene').focus();
  } catch (error) {
    reset('Não conectado.');
    const message = error instanceof Error ? error.message : String(error);
    showError(/full|locked|maxClients|seat/i.test(message)
      ? 'Sala cheia ou vaga indisponível. Apague o ID para procurar outra cópia da região.'
      : `Não foi possível entrar. Confirme o servidor e o ID da sala. ${message}`);
  } finally { connecting = false; }
}
form.addEventListener('submit', e => { e.preventDefault(); void enterRegion(); });

if (view && import.meta.env.VITE_NETWORK_TESTS === 'true') {
  attachNetworkLab(view, movement, {
    connection: () => ({ online, roomId: room?.roomId ?? null, sessionId: room?.sessionId ?? null, rttMs, rttSampleId }),
    async changeProfile(index) {
      movement.setAutomation();
      if (room) await room.leave();
      element<HTMLSelectElement>('network-profile').value = String(index);
      if (!nickname.value) nickname.value = 'Teste M06';
      targetRoom.value = '';
      await enterRegion();
      const deadline = performance.now() + 5000;
      while (!view?.info().position) {
        if (performance.now() > deadline) throw new Error('Estado inicial não recebido.');
        await new Promise(resolve => setTimeout(resolve, 25));
      }
    },
  });
}

leaveButton.addEventListener('click', async () => {
  const active = room;
  if (!active) return;
  movement.clear();
  leaveButton.disabled = true;
  status.textContent = 'Saindo…';
  try { await active.leave(); }
  catch (error) { showError(`Falha ao sair: ${String(error)}`); leaveButton.disabled = false; }
});

element<HTMLFormElement>('chat-form').addEventListener('submit', e => {
  e.preventDefault();
  if (!room || !online || !chatText.value.trim()) return;
  room.send('chat', chatText.value);
  chatText.value = '';
});
dropButton.addEventListener('click', () => { movement.clear(); room?.connection.close(); });

const pingTimer = window.setInterval(() => {
  if (!room || !online) return;
  const now = performance.now();
  for (const [id, sent] of pendingPings) if (now - sent > 3000) { pendingPings.delete(id); rttMs = null; }
  const id = pingId++;
  pendingPings.set(id, now); room.send('ping', id);
}, 1000);

window.addEventListener('pagehide', () => { void room?.leave(); });
if (import.meta.hot) import.meta.hot.dispose(() => { clearInterval(pingTimer); continentTools?.dispose(); diagnostics?.dispose(); movement.dispose(); void room?.leave(); view?.dispose(); });

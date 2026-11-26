import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseRegionContent } from '../packages/shared/src/content.ts';
import { guardedWrite, decideWrite, readEditorSnapshot, sha256, type EditorEntry } from './editor-pilot.ts';
import { authorObject, generateWorld, snapshotHash, validateBaseline, worldPatch, type AuthorOperation, type Templates, type WorldBaseline } from './world-edit.ts';
import { compileContent } from './content-compiler.ts';

export type RegionKey = 'technical' | 'adventure' | 'continent';
const json = (v: unknown) => JSON.stringify(v, null, 2) + '\n';
export function treeHash(directory: string): string {
  const files: [string, string][] = [];
  function walk(dir: string, relative = '') {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (e.isSymbolicLink()) throw new Error('Cena: links não suportados');
      const name = `${relative}${e.name}`;
      if (e.isDirectory()) walk(join(dir, e.name), `${name}/`);
      else if (e.isFile()) files.push([name, sha256(readFileSync(join(dir, e.name)))]);
    }
  }
  walk(directory); return sha256(JSON.stringify(files));
}
interface Active { id: string; baseline: WorldBaseline; treeHash: string }
interface Receipt { id: string; region?: RegionKey; kind: string; before: string; after: string; changes: string[]; sceneHash?: string; createdAt: string }
export class WorldWorkspace {
  readonly source: string; readonly scene: string; readonly sceneName: string; readonly project: string; readonly state: string;
  constructor(readonly root: string, readonly assertClosed: () => void, readonly region: RegionKey = 'technical') {
    if (region !== 'technical' && region !== 'adventure' && region !== 'continent') {
      throw new Error(`Região inválida: ${String(region)}. Regiões válidas: technical, adventure, continent.`);
    }
    this.sceneName = `${region}.scene`;
    this.source = join(root, `content/regions/${region}.json`);
    this.project = join(root, 'pilots/editor-m13/project');
    this.scene = join(this.project, `assets/${this.sceneName}`);
    this.state = region === 'technical' ? join(root, 'pilots/world-edit') : join(root, 'pilots/world-edit/regions', region);
  }
  private read<T>(path: string) { return JSON.parse(readFileSync(path, 'utf8')) as T; }
  private store(path: string, value: unknown) {
    mkdirSync(join(path, '..'), { recursive: true });
    const next = json(value);
    if (existsSync(path)) { const old = readFileSync(path, 'utf8'); if (old !== next) guardedWrite(path, old, next); }
    else writeFileSync(path, next, { flag: 'wx' });
  }
  private active() {
    const path = join(this.state, 'active.json');
    if (!existsSync(path)) return undefined;
    const active = this.read<Active>(path); validateBaseline(active.baseline); return active;
  }
  assetExists = (path: string) => {
    const filename = join(this.root, 'apps/client/public', path);
    return existsSync(filename) && statSync(filename).isFile();
  };
  private loadAssets(sourceText?: string): { assetHash: string; glbByPath?: Record<string, Buffer> } {
    if (this.region === 'technical') {
      const hash = sha256(readFileSync(join(this.root, 'apps/client/public/assets/test-marker-flat.glb')));
      if (hash !== 'b4fe16f70b124c8544bd1d5898e3df4861a3bd7020922b8fae83c855c5767158') throw new Error('GLB ciano difere do modelo mínimo observado; M2 não reconstrói geometria de um novo asset.');
      return { assetHash: hash };
    }
    const text = sourceText ?? readFileSync(this.source, 'utf8');
    const content = parseRegionContent(JSON.parse(text), 'fonte', this.assetExists);
    const glbByPath: Record<string, Buffer> = {};
    const hashes: [string, string, string][] = [];
    for (const a of content.assets) {
      const full = join(this.root, 'apps/client/public', a.path);
      if (!existsSync(full)) throw new Error(`GLB da região ausente: ${a.path}`);
      const bytes = readFileSync(full);
      glbByPath[a.path] = bytes;
      hashes.push([a.id, a.path, sha256(bytes)]);
    }
    return { assetHash: sha256(JSON.stringify(hashes)), glbByPath };
  }
  private async compile(text: string) { return compileContent(text, pathToFileURL(join(this.root, 'apps/client/public/'))); }
  private compiled(text: string) {
    const dir = join(this.root, 'content/generated'); mkdirSync(dir, { recursive: true });
    const path = join(dir, `${this.region}.json`);
    if (existsSync(path)) { const old = readFileSync(path, 'utf8'); if (old !== text) guardedWrite(path, old, text); }
    else writeFileSync(path, text, { flag: 'wx' });
  }
  private archiveDirectory(label: string) {
    const path = join(this.state, 'archives', `${new Date().toISOString().replace(/[:.]/g, '-')}-${label}-${randomUUID()}`);
    mkdirSync(path, { recursive: true }); return path;
  }
  private templates(): { templates: Templates; fixture: string; hashes: Record<string, string> } {
    const fixture = join(this.root, 'pilots/editor-m13/editor-after.scene'), snapshot = readEditorSnapshot(fixture);
    const entry = (name: string): EditorEntry => {
      const matches = snapshot.entries.filter(e => e.node.name === name);
      if (matches.length !== 1) throw new Error(`Fixture 5.5.2 inválida: ${name}`); return matches[0]!;
    };
    return { fixture, hashes: snapshot.geometryHashes, templates: { box: entry('isekai:block-east'), wrapper: entry('isekai:marker-a'), child: entry('test-cube-base-pivot'), floor: entry('reference-floor') } };
  }
  private selectScene() {
    this.assertClosed();
    const projectFile = join(this.project, 'project.bjseditor'), oldProject = readFileSync(projectFile, 'utf8');
    const settings = JSON.parse(oldProject); settings.lastOpenedScene = `/assets/${this.sceneName}`;
    if (json(settings) !== oldProject) {
      const archive = this.archiveDirectory('project-settings'); writeFileSync(join(archive, 'project.bjseditor'), oldProject);
      guardedWrite(projectFile, oldProject, json(settings));
    }
  }
  async edit(fromSource = false, options?: { skipSelectProject?: boolean }) {
    this.assertClosed();
    const sourceText = readFileSync(this.source, 'utf8'); await this.compile(sourceText);
    const active = this.active();
    if (active && existsSync(this.scene) && !fromSource) {
      if (sha256(sourceText) === sha256(active.baseline.sourceText)) { if (!options?.skipSelectProject) this.selectScene(); return { region: this.region, scene: this.sceneName, action: 'reabrir cena existente; trabalho salvo preservado', id: active.id }; }
      if (treeHash(this.scene) !== active.treeHash) throw new Error('CONFLITO: JSON e cena mudaram. Nada substituído. Aplique/resolva a edição ou use world:edit -- --from-source para arquivar a cena e regenerar explicitamente do JSON.');
    } else if (!active && existsSync(this.scene) && !fromSource) throw new Error('Cena existente sem baseline. Preservada; use --from-source para arquivar e regenerar explicitamente.');
    const { fixture, hashes, templates } = this.templates();
    const { assetHash, glbByPath } = this.loadAssets(sourceText);
    const generatedGeometries: Record<string, Buffer> = {};
    const baseline = generateWorld(
      sourceText,
      templates,
      hashes,
      assetHash,
      this.region !== 'technical' ? { sceneName: this.sceneName, glbByPath, generatedGeometries } : { sceneName: this.sceneName }
    );
    const id = randomUUID(), stage = join(this.project, `assets/.${this.region}-${id}.scene`);
    mkdirSync(this.state, { recursive: true });
    mkdirSync(join(this.project, 'assets'), { recursive: true });
    const previousHash = existsSync(this.scene) ? treeHash(this.scene) : undefined;
    mkdirSync(stage);
    // Diretórios/formatos vêm do salvamento real; somente referências técnicas são copiadas.
    for (const e of readdirSync(fixture, { withFileTypes: true })) if (e.isDirectory()) mkdirSync(join(stage, e.name));
    for (const geomFile of Object.keys(baseline.snapshot.geometryHashes)) {
      const fromFixture = join(fixture, 'geometries', geomFile);
      if (generatedGeometries[geomFile]) writeFileSync(join(stage, 'geometries', geomFile), generatedGeometries[geomFile]);
      else if (existsSync(fromFixture)) cpSync(fromFixture, join(stage, 'geometries', geomFile));
    }
    cpSync(join(fixture, 'lights'), join(stage, 'lights'), { recursive: true });
    for (const entry of baseline.snapshot.entries) writeFileSync(join(stage, 'meshes', `${entry.node.id}.json`), json({ meshes: [entry.node], ...entry.support }));
    const config = this.read<Record<string, unknown>>(join(fixture, 'config.json'));
    const camera = config.editorCamera as Record<string, unknown>;
    if (this.region === 'adventure') {
      camera.position = [1800, 3800, -5600]; camera.rotation = [.54, -.32, 0];
    } else if (this.region === 'continent') {
      camera.position = [0, 18000, -28000]; camera.rotation = [.52, 0, 0]; camera.speed = 12000; camera.minZ = 50; camera.maxZ = 6000000;
    } else {
      camera.position = [1700, 1800, -2200]; camera.rotation = [.575, -.65, 0];
    }
    config.rendering = []; config.metadata = {}; config.animations = [];
    writeFileSync(join(stage, 'config.json'), json(config));
    if (snapshotHash(readEditorSnapshot(stage)) !== snapshotHash(baseline.snapshot)) throw new Error('Verificação da cena gerada falhou; staging preservado');
    this.assertClosed();
    if (sha256(readFileSync(this.source)) !== sha256(sourceText)) throw new Error('Fonte mudou durante preparação; staging preservado');
    if (previousHash !== undefined) {
      if (treeHash(this.scene) !== previousHash) throw new Error('Cena mudou durante preparação; staging preservado');
      const archive = this.archiveDirectory('scene');
      // rename preserva todos os arquivos antigos, inclusive objetos fora do recorte.
      renameSync(this.scene, join(archive, this.sceneName));
      if (active) writeFileSync(join(archive, 'active.json'), json(active));
    }
    renameSync(stage, this.scene);
    const next: Active = { id, baseline, treeHash: treeHash(this.scene) };
    this.store(join(this.state, 'active.json'), next);
    if (!options?.skipSelectProject) this.selectScene();
    return { region: this.region, scene: this.sceneName, action: 'região gerada do JSON atual', id, objects: baseline.objects.length };
  }
  private proposal() {
    const active = this.active(); if (!active || !existsSync(this.scene)) throw new Error('Execute world:edit primeiro; cena ausente não é intenção de apagar objetos');
    if (this.loadAssets(active.baseline.sourceText).assetHash !== active.baseline.assetHash) throw new Error('GLB original mudou; arquive/reprepare do JSON antes de aplicar');
    const saved = readEditorSnapshot(this.scene), patch = worldPatch(active.baseline, saved, this.assetExists);
    const current = readFileSync(this.source, 'utf8');
    decideWrite(current, active.baseline.sourceText, patch.targetText);
    return { active, saved, patch, current, tree: treeHash(this.scene) };
  }
  async preview() {
    const { patch } = this.proposal(); await this.compile(patch.targetText);
    return { region: this.region, scene: this.sceneName, action: 'dry-run; fonte intacta', changes: patch.changes, noOp: patch.changes.length === 0 };
  }
  private receipt(kind: string, before: string, after: string, changes: string[], sceneHash?: string) {
    const record: Receipt = { id: randomUUID(), region: this.region, kind, before, after, changes, sceneHash, createdAt: new Date().toISOString() };
    const directory = join(this.state, 'transactions', record.id); mkdirSync(directory, { recursive: true });
    writeFileSync(join(directory, 'receipt.json'), json(record));
    writeFileSync(join(directory, 'changes.diff'), changes.join('\n\n') + '\n');
    return { record, directory };
  }
  async apply() {
    const p = this.proposal(), compiled = await this.compile(p.patch.targetText);
    if (treeHash(this.scene) !== p.tree) throw new Error('Cena mudou durante leitura/validação; salve novamente e repita. Fonte intacta.');
    decideWrite(readFileSync(this.source, 'utf8'), p.active.baseline.sourceText, p.patch.targetText);
    if (p.patch.changes.length === 0) {
      this.compiled(compiled);
      // Ctrl+S pode persistir só a câmera/configuração do Editor. Aceitar essa
      // vista sem escrever a fonte permite compor no próximo ciclo normalmente.
      this.store(join(this.state, 'active.json'), { ...p.active, baseline: { ...p.active.baseline, snapshot: p.saved }, treeHash: p.tree });
      return { region: this.region, scene: this.sceneName, action: 'no-op; nenhuma escrita na fonte', changes: [] };
    }
    const { record, directory } = this.receipt('editor', p.active.baseline.sourceText, p.patch.targetText, p.patch.changes, p.patch.sceneHash);
    // Journal gravado antes da fonte: reexecução recupera apply interrompido sem perder baseline.
    cpSync(this.scene, join(directory, 'editor-saved.scene'), { recursive: true });
    writeFileSync(join(directory, 'baseline.json'), json(p.active));
    if (treeHash(this.scene) !== p.tree) throw new Error('Cena mudou ao arquivar; fonte intacta');
    const next = decideWrite(readFileSync(this.source, 'utf8'), record.before, record.after);
    if (next !== null) guardedWrite(this.source, p.current, next);
    this.compiled(compiled);
    const active: Active = { id: record.id, baseline: { ...p.active.baseline, sourceText: record.after, snapshot: p.saved }, treeHash: p.tree };
    this.store(join(this.state, 'active.json'), active);
    this.store(join(this.state, 'last-applied.json'), { id: record.id });
    writeFileSync(join(directory, 'committed.json'), json({ sourceHash: sha256(record.after) }));
    return { region: this.region, scene: this.sceneName, action: 'aplicado; dados gerados. Reinicie o dev no terminal dele e recarregue as duas sessões.', transaction: record.id, changes: record.changes };
  }
  async author(op: AuthorOperation, dryRun = false) {
    this.assertClosed();
    const current = readFileSync(this.source, 'utf8'), active = this.active();
    if (!active && existsSync(this.scene)) throw new Error('Cena existente sem baseline; resolver com world:edit antes de compor.');
    if (active && (treeHash(this.scene) !== active.treeHash || sha256(current) !== sha256(active.baseline.sourceText))) throw new Error('Há edição visual/fonte ainda não conciliada. Aplicar ou resolver antes de compor novos objetos.');
    const patch = authorObject(current, op, this.assetExists), compiled = await this.compile(patch.targetText);
    if (dryRun) return { region: this.region, scene: this.sceneName, action: 'dry-run de composição; fonte intacta', changes: patch.changes };
    const { record, directory } = this.receipt('author', current, patch.targetText, patch.changes);
    this.assertClosed(); guardedWrite(this.source, current, patch.targetText); this.compiled(compiled);
    this.store(join(this.state, 'last-applied.json'), { id: record.id });
    writeFileSync(join(directory, 'committed.json'), json({ sourceHash: sha256(record.after) }));
    // Cena anterior só é regenerada se não houver edição pendente; cópia sempre preservada.
    const edit = await this.edit(); return { region: this.region, scene: this.sceneName, action: 'composição aplicada e cena preparada; execute world:edit para abrir', transaction: record.id, changes: patch.changes, edit };
  }
  async undo(id?: string, dryRun = false) {
    const lastAppliedPath = join(this.state, 'last-applied.json');
    if (!id && !existsSync(lastAppliedPath)) throw new Error(`Nenhuma aplicação anterior registrada para a região ${this.region}`);
    const selected = id ?? this.read<{ id: string }>(lastAppliedPath).id;
    if (!/^[a-f0-9-]{36}$/.test(selected)) throw new Error('Transação inválida');
    const receiptPath = join(this.state, 'transactions', selected, 'receipt.json');
    if (!existsSync(receiptPath)) throw new Error(`Transação ${selected} não pertence à região ${this.region}`);
    const record = this.read<Receipt>(receiptPath);
    if (record.region && record.region !== this.region) throw new Error(`Transação ${selected} pertence à região ${record.region}, não a ${this.region}`);
    const current = readFileSync(this.source, 'utf8'), next = decideWrite(current, record.before, record.after, true);
    const compiled = await this.compile(next ?? current);
    if (!dryRun && next !== null) { guardedWrite(this.source, current, next); this.compiled(compiled); }
    return { region: this.region, scene: this.sceneName, action: dryRun ? 'dry-run da reversão; fonte intacta' : next === null ? 'reversão já aplicada (no-op)' : 'revertido; cena preservada. Feche o Editor e use world:edit -- --from-source para regenerar.', transaction: selected, beforeHash: sha256(current), afterHash: sha256(next ?? current) };
  }
  status() {
    const active = this.active(), sourceText = readFileSync(this.source, 'utf8');
    const content = parseRegionContent(JSON.parse(sourceText), 'fonte', this.assetExists);
    return { region: this.region, sceneName: this.sceneName, sourceHash: sha256(sourceText), objects: content.presentation.objects.length, boxes: content.colliders.length,
      baseline: active?.id, sourceChanged: !!active && sha256(sourceText) !== sha256(active.baseline.sourceText), sceneChanged: !!active && (!existsSync(this.scene) || treeHash(this.scene) !== active.treeHash), scene: this.scene };
  }
}

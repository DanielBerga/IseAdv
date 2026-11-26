"""Gera a escultura macro de alta definição do Continente dos Ecos no Blender 5.2 (continent-base.blend + continent-base.glb)."""

from collections import deque
import json
import math
import os
import struct
import numpy as np
import bpy
import bmesh
from mathutils import Vector

ROOT_DIR = (
    os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    if "__file__" in globals()
    else r"C:\Users\vaniv\DAN\IseAdv"
)
BOUNDS_IMG = os.path.join(ROOT_DIR, "content", "reference", "continent-bounds-map.jpg")
THEMED_IMG = os.path.join(ROOT_DIR, "content", "reference", "continent-themed-map.jpg")
BLEND_PATH = os.path.join(ROOT_DIR, "content", "sources", "continent-base.blend")
GLB_PATH = os.path.join(ROOT_DIR, "apps", "client", "public", "assets", "continent", "continent-base.glb")

# Calibração métrica (1 quadrado da grade = 10 m -> 3.78 px/m; escala 1:100 para 28.000 m x 16.000 m)
CENTER_X_PX = 530.0
CENTER_Y_TOPDOWN = 280.5
PX_PER_M = 3.78

# Malha mestre de alta resolução para escultura suave + falésias nítidas no Blender
GRID_STEP = 0.65
X_MIN, X_MAX = -119.0, 126.7
Y_MIN, Y_MAX = -71.5, 65.0
SEA_LEVEL = -1.8

# Materiais neutros de escultura (foco em forma, relevo e limites; sem pintura/textura de biomas nesta etapa)
SCULPT_MATERIALS = [
    ("mat-terreno-escultura", "#d4cfc4", 0.0, 0.78),
    ("mat-base-submersa", "#70757a", 0.0, 0.90),
]


def hex_to_linear(hex_str: str) -> tuple[float, float, float, float]:
    h = hex_str.lstrip("#")
    rgb = [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]

    def s2l(c: float) -> float:
        return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92

    return (s2l(rgb[0]), s2l(rgb[1]), s2l(rgb[2]), 1.0)


# ---------------- Ruídos procedurais vetorizados (NumPy) ----------------

def _hash2(ix: np.ndarray, iy: np.ndarray, seed: int) -> np.ndarray:
    n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = (n ^ (n >> 16)) & 0xFFFFFFFF
    return n.astype(np.float64) / 4294967295.0


def vnoise(x: np.ndarray, y: np.ndarray, scale: float, seed: int = 1) -> np.ndarray:
    gx = x / scale
    gy = y / scale
    ix = np.floor(gx).astype(np.int64)
    iy = np.floor(gy).astype(np.int64)
    fx = gx - ix
    fy = gy - iy
    ux = fx * fx * fx * (fx * (fx * 6.0 - 15.0) + 10.0)
    uy = fy * fy * fy * (fy * (fy * 6.0 - 15.0) + 10.0)

    v00 = _hash2(ix, iy, seed)
    v10 = _hash2(ix + 1, iy, seed)
    v01 = _hash2(ix, iy + 1, seed)
    v11 = _hash2(ix + 1, iy + 1, seed)

    a = v00 + (v10 - v00) * ux
    b = v01 + (v11 - v01) * ux
    return (a + (b - a) * uy) * 2.0 - 1.0


def fbm(x: np.ndarray, y: np.ndarray, scale: float, octaves: int = 4, seed: int = 1, gain: float = 0.5) -> np.ndarray:
    val = np.zeros_like(x, dtype=np.float64)
    amp = 1.0
    norm = 0.0
    freq_scale = scale
    for o in range(octaves):
        c, s = math.cos(0.55 * o), math.sin(0.55 * o)
        rx = x * c - y * s
        ry = x * s + y * c
        val += amp * vnoise(rx, ry, freq_scale, seed + o * 31)
        norm += amp
        amp *= gain
        freq_scale *= 0.5
    return val / norm


def ridged(x: np.ndarray, y: np.ndarray, scale: float, octaves: int = 4, seed: int = 7) -> np.ndarray:
    val = np.zeros_like(x, dtype=np.float64)
    amp = 1.0
    weight = np.ones_like(x, dtype=np.float64)
    norm = 0.0
    freq_scale = scale
    for o in range(octaves):
        c, s = math.cos(0.62 * o), math.sin(0.62 * o)
        rx = x * c - y * s
        ry = x * s + y * c
        signal = 1.0 - np.abs(vnoise(rx, ry, freq_scale, seed + o * 47))
        signal = signal * signal * weight
        weight = np.clip(signal * 1.8, 0.15, 1.0)
        val += signal * amp
        norm += amp
        amp *= 0.5
        freq_scale *= 0.48
    return val / norm


def voronoi_edge(x: np.ndarray, y: np.ndarray, cell_size: float, jitter: float = 0.78, seed: int = 99) -> tuple[np.ndarray, np.ndarray]:
    """Retorna (f1, f2 - f1): distância ao centro da célula e distância à borda poligonal."""
    gx = x / cell_size
    gy = y / cell_size
    ix = np.floor(gx).astype(np.int64)
    iy = np.floor(gy).astype(np.int64)
    d1 = np.full_like(x, 1e9, dtype=np.float64)
    d2 = np.full_like(x, 1e9, dtype=np.float64)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            cx = ix + dx
            cy = iy + dy
            ox = cx + 0.5 + jitter * (_hash2(cx, cy, seed) - 0.5)
            oy = cy + 0.5 + jitter * (_hash2(cx, cy, seed + 13) - 0.5)
            dist = np.hypot(gx - ox, gy - oy)
            swap1 = dist < d1
            d2 = np.where(swap1, d1, np.minimum(d2, dist))
            d1 = np.where(swap1, dist, d1)
    return d1, d2 - d1


def sstep(edge0: float | np.ndarray, edge1: float | np.ndarray, x: np.ndarray | float) -> np.ndarray:
    t = np.clip((x - edge0) / (edge1 - edge0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def terrace(h: np.ndarray, step: float, sharpness: float = 0.82) -> np.ndarray:
    lvl = h / step
    fl = np.floor(lvl)
    frac = lvl - fl
    half = 0.5 * (1.0 - sharpness)
    ramp = sstep(0.5 - half, 0.5 + half, frac)
    return (fl + ramp) * step


def seg_dist_np(px: np.ndarray, py: np.ndarray, ax: float, ay: float, bx: float, by: float) -> np.ndarray:
    vx, vy = bx - ax, by - ay
    denom = vx * vx + vy * vy
    if denom < 1e-9:
        return np.hypot(px - ax, py - ay)
    t = np.clip(((px - ax) * vx + (py - ay) * vy) / denom, 0.0, 1.0)
    return np.hypot(px - (ax + t * vx), py - (ay + t * vy))


def polyline_dist_np(px: np.ndarray, py: np.ndarray, pts: list[tuple[float, float]]) -> np.ndarray:
    d = np.full_like(px, 1e9, dtype=np.float64)
    for (ax, ay), (bx, by) in zip(pts[:-1], pts[1:]):
        d = np.minimum(d, seg_dist_np(px, py, ax, ay, bx, by))
    return d


def polyline_track_np(
    px: np.ndarray, py: np.ndarray, pts: list[tuple[float, float, float]]
) -> tuple[np.ndarray, np.ndarray]:
    """Retorna (distância mínima à polilinha XY, elevação Z interpolada por comprimento de arco)."""
    best_d = np.full_like(px, 1e9, dtype=np.float64)
    best_z = np.full_like(px, pts[0][2], dtype=np.float64)
    for (ax, ay, az), (bx, by, bz) in zip(pts[:-1], pts[1:]):
        vx, vy = bx - ax, by - ay
        denom = vx * vx + vy * vy
        t = np.zeros_like(px, dtype=np.float64) if denom < 1e-9 else np.clip(((px - ax) * vx + (py - ay) * vy) / denom, 0.0, 1.0)
        d = np.hypot(px - (ax + t * vx), py - (ay + t * vy))
        closer = d < best_d
        best_d = np.where(closer, d, best_d)
        best_z = np.where(closer, az + t * (bz - az), best_z)
    return best_d, best_z


# ---------------- Extração nítida da silhueta costeira e ilhotas ----------------

def extract_land_field() -> tuple[np.ndarray, float, float, float]:
    img_b = bpy.data.images.load(BOUNDS_IMG, check_existing=True)
    img_t = bpy.data.images.load(THEMED_IMG, check_existing=True)
    w, h = img_b.size[0], img_b.size[1]
    if tuple(img_t.size) != (w, h):
        raise RuntimeError(f"Dimensões divergentes das referências: {tuple(img_b.size)} vs {tuple(img_t.size)}")

    pb = np.array(img_b.pixels[:], dtype=np.float32).reshape((h, w, 4))[::-1, :, :3]
    pt = np.array(img_t.pixels[:], dtype=np.float32).reshape((h, w, 4))[::-1, :, :3]
    rb, gb, bb = pb[:, :, 0], pb[:, :, 1], pb[:, :, 2]
    rt, gt, bt = pt[:, :, 0], pt[:, :, 1], pt[:, :, 2]

    yy, xx = np.mgrid[0:h, 0:w]
    border = (xx < 26) | (xx > 994) | (yy < 26) | (yy > 544) | ((xx < 320) & (yy < 95)) | ((xx < 145) & (yy < 150))

    dx_se = np.maximum(0.0, (xx - 935.0) / 55.0)
    dy_se = np.maximum(0.0, (yy - 475.0) / 64.0)
    ang_se = np.arctan2(dy_se, dx_se + 1e-9)
    se_cut = (xx > 935) & (yy > 475) & (
        np.hypot(dx_se, dy_se) > (0.96 + 0.06 * np.sin(ang_se * 7.0) + 0.04 * np.cos(ang_se * 13.0))
    )

    sea_bounds = (rb >= 0.58) & (rb <= 0.765) & ((bb - rb) >= 0.045) & ((gb - rb) >= 0.035)
    sea_themed = (rt < 0.44) & ((bt - rt) >= 0.14) & (rb < 0.78)
    smoke_over_sea = ((xx > 884) & (yy >= 310) & (yy < 394)) | ((xx > 945) & (yy >= 350) & (yy < 402))
    water = border | se_cut | sea_bounds | sea_themed | smoke_over_sea

    # Flood-fill do oceano externo
    w_list = water.tolist()
    es = [[0] * w for _ in range(h)]
    es[0][0] = 1
    q = deque([(0, 0)])
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not es[ny][nx] and w_list[ny][nx]:
                es[ny][nx] = 1
                q.append((ny, nx))

    # Preservar continente principal + ilhotas costeiras reais (descartando artefatos da grade)
    vis = [[0] * w for _ in range(h)]
    land = np.zeros((h, w), dtype=np.float32)
    comps: list[list[tuple[int, int]]] = []
    for y in range(h):
        for x in range(w):
            if not es[y][x] and not vis[y][x]:
                cq = deque([(y, x)])
                vis[y][x] = 1
                pts: list[tuple[int, int]] = []
                while cq:
                    cy, cx = cq.popleft()
                    pts.append((cx, cy))
                    for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                        if 0 <= ny < h and 0 <= nx < w and not es[ny][nx] and not vis[ny][nx]:
                            vis[ny][nx] = 1
                            cq.append((ny, nx))
                if len(pts) >= 60:
                    comps.append(pts)

    comps.sort(key=len, reverse=True)
    for idx, pts in enumerate(comps):
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        cy_mean = sum(ys) / len(pts)
        span_x = max(xs) - min(xs)
        if idx == 0 or (span_x < 60 and 38.0 < cy_mean < 502.0):
            for px, py in pts:
                land[py, px] = 1.0

    # Reabrir a água marinha da bacia sul do fiorde da Bastilha (cabeceira curva limpa sem invadir cabeceiras laterais)
    fjord_head = np.hypot((xx - 610.0) / 40.0, (yy - 446.0) / 42.0) < 1.0
    fjord_box = (xx >= 556) & (xx <= 654) & (yy >= 404) & (yy <= 520) & sea_bounds & fjord_head
    land[fjord_box] = 0.0
    # Remover integralmente as faixas das duas pontes 2D dentro do canal marinho [560..660, 402..496]
    bridge1 = seg_dist_np(xx.astype(np.float64), yy.astype(np.float64), 565.0, 442.0, 635.0, 475.0) < 13.0
    bridge2 = seg_dist_np(xx.astype(np.float64), yy.astype(np.float64), 620.0, 396.0, 658.0, 420.0) < 11.5
    land[(bridge1 | bridge2) & (xx >= 560) & (xx <= 660) & (yy >= 402) & (yy <= 496)] = 0.0

    # Amostragem em grade métrica fina (0.45 m) com filtro Gaussiano curto (sigma = 0.80 m) p/ costa nítida e suave
    fine_step = 0.45
    fx0, fy0 = -124.0, -76.0
    fnx = int(round((132.0 - fx0) / fine_step)) + 1
    fny = int(round((72.0 - fy0) / fine_step)) + 1

    xm = fx0 + np.arange(fnx, dtype=np.float64)[None, :] * fine_step
    ym = fy0 + np.arange(fny, dtype=np.float64)[:, None] * fine_step
    px_f = CENTER_X_PX + xm * PX_PER_M
    py_f = CENTER_Y_TOPDOWN - ym * PX_PER_M

    px0 = np.clip(np.floor(px_f).astype(np.int64), 0, w - 2)
    py0 = np.clip(np.floor(py_f).astype(np.int64), 0, h - 2)
    tx = np.clip(px_f - px0, 0.0, 1.0)
    ty = np.clip(py_f - py0, 0.0, 1.0)

    raw = (
        land[py0, px0] * (1.0 - tx) * (1.0 - ty)
        + land[py0, px0 + 1] * tx * (1.0 - ty)
        + land[py0 + 1, px0] * (1.0 - tx) * ty
        + land[py0 + 1, px0 + 1] * tx * ty
    )

    sigma_cells = 0.80 / fine_step
    rad = max(2, int(math.ceil(sigma_cells * 3.0)))
    ks = np.array([math.exp(-0.5 * (k / sigma_cells) ** 2) for k in range(-rad, rad + 1)], dtype=np.float64)
    ks /= ks.sum()

    pad_x = np.pad(raw, ((0, 0), (rad, rad)), mode="edge")
    tmp = sum(ks[k] * pad_x[:, k : k + fnx] for k in range(len(ks)))
    pad_y = np.pad(tmp, ((rad, rad), (0, 0)), mode="edge")
    smooth_f = sum(ks[k] * pad_y[k : k + fny, :] for k in range(len(ks)))
    return smooth_f, fx0, fy0, fine_step


def sample_field_np(field: np.ndarray, fx0: float, fy0: float, step: float, x: np.ndarray, y: np.ndarray) -> np.ndarray:
    fny, fnx = field.shape
    gx = (x - fx0) / step
    gy = (y - fy0) / step
    i0 = np.clip(np.floor(gx).astype(np.int64), 0, fnx - 2)
    j0 = np.clip(np.floor(gy).astype(np.int64), 0, fny - 2)
    tx = np.clip(gx - i0, 0.0, 1.0)
    ty = np.clip(gy - j0, 0.0, 1.0)
    a = field[j0, i0] * (1.0 - tx) + field[j0, i0 + 1] * tx
    b = field[j0 + 1, i0] * (1.0 - tx) + field[j0 + 1, i0 + 1] * tx
    return a * (1.0 - ty) + b * ty


# ---------------- Geologia de Mundo Colidido (8 Regiões Sem Transição Gradual) ----------------

def compute_heights_np(x: np.ndarray, y: np.ndarray, land_val: np.ndarray) -> np.ndarray:
    # Distorção tectônica de domínio para que as falhas entre biomas sejam fraturas geológicas vivas, não retas
    warp_a = 2.6 * fbm(x, y, 16.0, octaves=3, seed=11)
    warp_b = 1.8 * fbm(x + 90.0, y - 50.0, 9.5, octaves=3, seed=29)
    wx = x + warp_a
    wy = y + warp_b

    # Suturas tectônicas abruptas (transição de 1.6 m — colisão direta entre mundos!)
    FAULT_W = 1.6

    # 1. Sutura Central de Convergenia (bacia octogonal lapidada r ~ 21 m)
    ang_c = np.arctan2(y, x)
    oct_r = np.hypot(x, y) / (0.96 + 0.04 * np.cos(8.0 * ang_c))
    w_conv = sstep(21.8, 20.2, oct_r)

    # 2. Sutura Salina (SW) — falha norte nítida (1.10 m) contra Bosques e falha leste nítida (1.15 m) contra Bastilha/Convergenia
    salina_n_line = 3.8 + 0.07 * (wx + 45.0)
    salina_e_line = -17.5 + 0.16 * wy
    fault_salina_n = 1.10
    fault_salina_e = 1.15
    w_salina = sstep(salina_n_line + fault_salina_n, salina_n_line - fault_salina_n, wy) * sstep(
        salina_e_line + fault_salina_e, salina_e_line - fault_salina_e, wx
    )

    # 3. Sutura Bosques Micóticos (NW) — escarpa leste nítida (1.15 m) contra Mata e muralha sul (1.10 m) contra Salina
    bosques_e_line = -45.5 - 0.26 * (wy - 12.0)
    fault_bosques_e = 1.15
    w_bosques = sstep(bosques_e_line + fault_bosques_e, bosques_e_line - fault_bosques_e, wx) * sstep(
        salina_n_line - fault_salina_n, salina_n_line + fault_salina_n, wy
    )

    # 4. Sutura Geleira do Relógio Parado (N/NE) — falha oeste nítida contra Mata e cavalgamento sul contra Planalto
    geleira_w_line = 1.5 + 0.34 * np.maximum(0.0, wy - 33.0)
    geleira_s_line = 33.2 - 0.11 * np.maximum(0.0, wx - 35.0)
    fault_gel = 1.15
    w_geleira = sstep(geleira_w_line - fault_gel, geleira_w_line + fault_gel, wx) * sstep(
        geleira_s_line - fault_gel, geleira_s_line + fault_gel, wy
    )

    # 5. Sutura Cicatriz da Colisão (SE) — trincheira diagonal nítida (1.15 m) contra Bastilha
    cicatriz_n_line = -34.5 + 0.37 * (wx - 48.0) - 0.13 * np.maximum(0.0, wx - 80.0)
    fault_cic = 1.15
    w_cicatriz = sstep(33.0 - fault_cic, 33.0 + fault_cic, wx) * sstep(
        cicatriz_n_line + fault_cic, cicatriz_n_line - fault_cic, wy
    )

    # 6. Sutura Planalto da Alvorada (E) — muralha oeste contra Convergenia e escarpa sul estreita (1.1 m) contra Bastilha
    alvorada_w_line = 16.5 - 0.08 * wy
    alvorada_s_line = -7.8 + 0.07 * (wx - 25.0)
    fault_alv_s = 1.1
    w_alvorada = (
        sstep(alvorada_w_line - FAULT_W, alvorada_w_line + FAULT_W, wx)
        * sstep(alvorada_s_line - fault_alv_s, alvorada_s_line + fault_alv_s, wy)
        * (1.0 - w_geleira)
        * (1.0 - w_cicatriz)
    )

    # 7. Mata das Feras (N/NW central)
    mata_s_line = 11.5 - 0.12 * np.minimum(0.0, wx + 15.0)
    fault_mata_s = 1.25
    w_mata = (
        sstep(mata_s_line - fault_mata_s, mata_s_line + fault_mata_s, wy)
        * (1.0 - w_bosques)
        * (1.0 - w_geleira)
        * (1.0 - w_alvorada)
        * (1.0 - w_salina)
    )

    # 8. Bastilha da Forja (S/SE central — ocupa o bloco restante ao sul)
    rem = np.maximum(0.0, 1.0 - (w_conv + w_salina + w_bosques + w_geleira + w_cicatriz + w_alvorada + w_mata))
    w_bastilha = rem

    # Normalizar pesos de partição tectônica
    outside_conv = 1.0 - w_conv
    total_reg = w_salina + w_bosques + w_geleira + w_cicatriz + w_alvorada + w_mata + w_bastilha + 1e-8
    w_salina = outside_conv * (w_salina / total_reg)
    w_bosques = outside_conv * (w_bosques / total_reg)
    w_geleira = outside_conv * (w_geleira / total_reg)
    w_cicatriz = outside_conv * (w_cicatriz / total_reg)
    w_alvorada = outside_conv * (w_alvorada / total_reg)
    w_mata = outside_conv * (w_mata / total_reg)
    w_bastilha = outside_conv * (w_bastilha / total_reg)

    # --- Assinaturas morfológicas exclusivas de cada região ---

    # [Convergenia] Bacia central nivelada em 0.0 m + anel anfiteatro octogonal (+2.1 m na borda r=19.2..22.2 m)
    rim_ring = np.exp(-0.5 * ((oct_r - 20.6) / 1.15) ** 2)
    h_conv = 2.1 * rim_ring * sstep(18.2, 19.8, oct_r)

    # [R4 · Salina das Miragens] Planície poligonal (-0.55 m) + lagoa espelhada orgânica lisa + 2 bancos de sal + canais e dunas SW
    coast_safe_s = sstep(0.66, 0.90, land_val)
    _, salt_edge = voronoi_edge(x, y, cell_size=13.5, jitter=0.72, seed=41)
    salt_ridges_raw = 0.16 * sstep(0.11, 0.015, salt_edge)

    # Lagoa espelhada orgânica em 2 níveis (margem rasa -0.82 m + fundo liso -1.18 m sem polígonos internos)
    ang_lag = np.arctan2(wy + 16.5, wx + 67.0)
    lagoon_mod = 1.0 + 0.14 * np.cos(ang_lag * 3.0 + 0.5) + 0.09 * np.sin(ang_lag * 5.0 - 0.8)
    lagoon_u = np.hypot((wx + 67.0) / 21.5, (wy + 16.5) / 8.8) / lagoon_mod
    lagoon_clear = sstep(1.10, 0.82, lagoon_u)
    lagoon_cut = 0.27 * sstep(1.04, 0.88, lagoon_u) + 0.36 * sstep(0.76, 0.60, lagoon_u)

    # 2 Bancos elevados de sal (ilhas secas planas de referência tática)
    ang_b1 = np.arctan2(wy + 27.5, wx + 39.0)
    d_bank_se = np.hypot((wx + 39.0) / 8.5, (wy + 27.5) / 5.8) / (1.0 + 0.13 * np.cos(ang_b1 * 3.0 - 0.4))
    bank_se = 0.85 * sstep(1.06, 0.78, d_bank_se) * coast_safe_s

    ang_b2 = np.arctan2(wy + 9.5, wx + 86.5)
    d_bank_w = np.hypot((wx + 86.5) / 7.8, (wy + 9.5) / 5.4) / (1.0 + 0.12 * np.sin(ang_b2 * 3.0 + 0.7))
    bank_w = 0.78 * sstep(1.06, 0.78, d_bank_w) * coast_safe_s
    salt_banks = np.maximum(bank_se, bank_w)
    bank_top_mask = np.maximum(sstep(0.95, 0.70, d_bank_se), sstep(0.95, 0.70, d_bank_w))

    # 2 Canais sinuosos de salmoura drenando a lagoa para o litoral S/SW
    brine_sw = polyline_dist_np(wx, wy, [(-76.0, -21.5), (-81.5, -31.0), (-79.0, -41.5)])
    brine_s = polyline_dist_np(wx, wy, [(-58.0, -22.5), (-55.0, -32.5), (-57.5, -42.5)])
    brine_channels = (0.40 * sstep(2.1, 0.65, brine_sw) + 0.36 * sstep(1.9, 0.60, brine_s)) * (1.0 - lagoon_clear)

    # Borda costeira S/SW recortada com dunas baixas de sal alternando com enseadas rasas
    sw_band = sstep(-24.0, -34.0, wy) * sstep(-42.0, -56.0, wx)
    sw_wave = 0.5 + 0.5 * np.sin(wx * 0.24 + wy * 0.19 + 1.2 * fbm(wx, wy, 15.0, octaves=2, seed=47))
    sw_dunes = 0.62 * sw_band * sstep(0.52, 0.80, sw_wave) * coast_safe_s * (1.0 - lagoon_clear)
    sw_coves = 0.28 * sw_band * sstep(0.42, 0.16, sw_wave) * (1.0 - lagoon_clear)

    salt_ridges = salt_ridges_raw * (1.0 - lagoon_clear) * (1.0 - 0.70 * bank_top_mask)
    h_salina = (
        -0.55
        + salt_ridges
        - lagoon_cut
        + salt_banks
        - brine_channels
        + sw_dunes
        - sw_coves
        + 0.04 * fbm(x, y, 24.0, octaves=2, seed=5) * (1.0 - lagoon_clear)
    )

    # [R5 · Bosques Micóticos de Umbria] 3 bacias micóticas amplas + prateleiras suaves + 2 dolinas controladas + muralha sul nítida
    coast_safe_b = sstep(0.68, 0.92, land_val)
    basin_defs = (
        (-55.5, 16.0, 9.0, 6.8, 3.65),   # Bacia Leste (Entrada de Umbria / chegada de Convergenia)
        (-59.5, 31.0, 9.5, 7.2, 4.65),   # Bacia Norte (Bosque Profundo / conexão Mata das Feras)
        (-83.5, 22.5, 12.5, 8.2, 3.20),  # Bacia Oeste (Península dos Esporos)
    )
    basin_clear = np.zeros_like(x)
    basin_target = np.zeros_like(x)
    basin_w_sum = np.zeros_like(x)
    for bcx, bcy, brx, bry, bz in basin_defs:
        ang_b = np.arctan2(wy - bcy, wx - bcx)
        db = np.hypot((wx - bcx) / brx, (wy - bcy) / bry) / (
            1.0 + 0.12 * np.cos(ang_b * 3.0 - 0.5) + 0.08 * np.sin(ang_b * 4.0 + 0.8)
        )
        wb = sstep(1.18, 0.78, db)
        basin_clear = np.maximum(basin_clear, sstep(1.30, 0.90, db))
        basin_target += wb * (bz + 0.10 * fbm(x, y, 22.0, octaves=2, seed=63))
        basin_w_sum += wb

    fungal_raw = 3.55 + 1.35 * fbm(x, y, 24.0, octaves=3, seed=61)
    fungal_shelves = 0.55 * fungal_raw + 0.45 * terrace(fungal_raw, step=1.15, sharpness=0.72)
    nw_crown = (
        1.35
        * np.exp(-0.5 * (np.hypot((wx + 74.0) / 11.0, (wy - 33.5) / 6.5)) ** 2)
        * coast_safe_b
        * (1.0 - basin_clear)
    )
    shelf_base = fungal_shelves + nw_crown
    basin_blend = np.clip(basin_w_sum, 0.0, 1.0)
    basin_avg = np.where(basin_w_sum > 1e-6, basin_target / np.maximum(1e-6, basin_w_sum), shelf_base)
    bosques_surface = shelf_base * (1.0 - basin_blend) + basin_avg * basin_blend

    # 2 Dolinas de esporos controladas fora das trilhas e recuadas da falésia costeira
    dolina_carve = np.zeros_like(x)
    for dcx, dcy, dr_max, d_depth in ((-69.5, 13.5, 4.8, 0.85), (-95.5, 25.5, 4.4, 0.75)):
        du = np.hypot(wx - dcx, wy - dcy) / dr_max
        d_pit = -d_depth * sstep(0.95, 0.55, du)
        d_rim = 0.28 * np.exp(-0.5 * ((du - 1.06) / 0.12) ** 2)
        dolina_carve += (d_pit + d_rim) * coast_safe_b * (1.0 - basin_clear)

    # Muralha sul estreita e afiada separando Bosques Micóticos da Salina das Miragens
    south_wall_dist = wy - (salina_n_line + 2.0)
    south_ridge = (
        (3.4 + 2.0 * ridged(x, y, 12.0, octaves=3, seed=79))
        * np.exp(-0.5 * (south_wall_dist / 1.95) ** 2)
        * coast_safe_b
        * (1.0 - 0.85 * basin_clear)
    )
    h_bosques = bosques_surface + dolina_carve + south_ridge

    # [R2 · Mata das Feras e Espíritos] 3 clareiras jogáveis + vale fluvial escalonado + moldura costeira norte
    glade_defs = (
        (-21.5, 22.5, 7.5, 5.6, 3.45),   # Clareira Sul (chegada de Convergenia)
        (-5.5, 35.5, 8.2, 6.5, 4.25),    # Clareira Central (Santuário dos Espíritos / conexão Geleira)
        (-32.0, 31.5, 10.6, 7.8, 4.45),  # Clareira Noroeste (Despertar das Feras: spawns x=-36..-28, y=28..31)
    )
    glade_clear = np.zeros_like(x)
    glade_target = np.zeros_like(x)
    glade_w_sum = np.zeros_like(x)
    for gcx, gcy, grx, gry, gz in glade_defs:
        ang_g = np.arctan2(wy - gcy, wx - gcx)
        dg = np.hypot((wx - gcx) / grx, (wy - gcy) / gry) / (
            1.0 + 0.12 * np.cos(ang_g * 3.0 + 0.4) + 0.08 * np.sin(ang_g * 5.0 - 0.7)
        )
        wg = sstep(1.18, 0.78, dg)
        glade_clear = np.maximum(glade_clear, sstep(1.30, 0.92, dg))
        glade_target += wg * (gz + 0.12 * fbm(x, y, 22.0, octaves=2, seed=103))
        glade_w_sum += wg

    hills_base = (
        4.15
        + 1.15 * (0.5 + 0.5 * fbm(x, y, 20.0, octaves=3, seed=101))
        + 0.50 * ridged(x, y, 15.5, octaves=2, seed=109) * (1.0 - glade_clear)
    )
    glade_blend = np.clip(glade_w_sum, 0.0, 1.0)
    glade_avg = np.where(glade_w_sum > 1e-6, glade_target / np.maximum(1e-6, glade_w_sum), hills_base)
    mata_surface = hills_base * (1.0 - glade_blend) + glade_avg * glade_blend

    # Moldura Norte costeira (recuada da falésia e aberta na foz do rio) + espigão divisor Oeste
    main_river = polyline_dist_np(wx, wy, [(-22.5, 53.0), (-18.5, 42.5), (-15.5, 33.0), (-11.5, 25.0), (-8.0, 19.5)])
    trib_west = polyline_dist_np(wx, wy, [(-41.0, 45.0), (-30.0, 41.5), (-18.5, 39.5)])
    trib_east = polyline_dist_np(wx, wy, [(-1.5, 48.0), (-9.5, 44.0), (-18.0, 41.0)])
    river_mouth_open = 1.0 - sstep(7.5, 3.0, main_river)

    mata_north_ridge = (
        sstep(45.5, 50.5, wy)
        * (2.4 + 2.6 * ridged(x, y, 12.5, octaves=3, seed=113))
        * sstep(0.68, 0.92, land_val)
        * river_mouth_open
        * (1.0 - glade_clear)
    )
    mata_west_ridge = (
        (1.45 + 0.55 * ridged(x, y, 13.5, octaves=2, seed=117))
        * np.exp(-0.5 * ((wx - (bosques_e_line + 2.2)) / 1.75) ** 2)
        * (1.0 - glade_clear)
    )
    mata_elev = mata_surface + mata_north_ridge + mata_west_ridge

    # Vale fluvial dendrítico em 2 estágios: margem/terraço aluvial largo (~+1.85 m) + canal interno (~+0.85 m)
    w_bank = np.maximum.reduce([
        sstep(6.2, 2.8, main_river),
        0.85 * sstep(4.5, 2.0, trib_west),
        0.85 * sstep(4.3, 1.9, trib_east),
    ]) * (1.0 - 0.90 * glade_clear)
    w_chan = np.maximum.reduce([
        sstep(2.3, 0.85, main_river),
        sstep(1.7, 0.65, trib_west),
        sstep(1.6, 0.65, trib_east),
    ]) * (1.0 - 0.95 * glade_clear)
    bank_h = 1.85 + 0.15 * fbm(x, y, 16.0, octaves=2, seed=121)
    chan_h = 0.85 + 0.08 * fbm(x, y, 12.0, octaves=2, seed=123)
    mata_valley = mata_elev * (1.0 - w_bank) + bank_h * w_bank
    h_mata = np.maximum(0.55, mata_valley * (1.0 - w_chan) + chan_h * w_chan)

    # [R6 · Geleira do Relógio Parado] Campos de gelo amplos + 3 arenas concêntricas limpas + moldura alpina N/NE
    ice_south_plain = 6.15 + 0.20 * fbm(x, y, 26.0, octaves=2, seed=131)
    ice_upper_plain = 7.60 + 0.22 * fbm(x, y, 28.0, octaves=2, seed=133)
    w_upper_ice = sstep(40.2, 43.0, wy + 0.06 * (wx - 38.0))
    glacial_base = ice_south_plain * (1.0 - w_upper_ice) + ice_upper_plain * w_upper_ice

    # 3 Arenas Concêntricas Limpas (fundo plano amplo + degrau intermediário + bisel externo baixo)
    rings_carve = np.zeros_like(x)
    arena_clear = np.zeros_like(x)
    for rcx, rcy, r_max in ((24.5, 46.5, 9.0), (42.5, 48.0, 10.8), (60.5, 44.0, 10.2)):
        dr = np.hypot(x - rcx, y - rcy)
        u = dr / r_max
        arena_clear = np.maximum(arena_clear, sstep(1.32, 1.04, u))
        inner_flat = -0.95 * sstep(0.56, 0.46, u)
        mid_step = -0.45 * sstep(0.84, 0.74, u) * sstep(0.46, 0.56, u)
        outer_bezel = 0.65 * np.exp(-0.5 * ((u - 0.96) / 0.075) ** 2)
        rings_carve += inner_flat + mid_step + outer_bezel

    # Picos alpinos restritos à moldura costeira Norte (y >= 52.5) e maciço Nordeste (x >= 68), recuados da borda do mar
    north_rim = sstep(52.5, 56.5, wy) * (3.8 + 4.4 * ridged(x, y, 13.0, octaves=3, seed=137))
    ne_massif = sstep(68.0, 74.5, wx) * (3.4 + 3.8 * ridged(x, y, 12.0, octaves=3, seed=139))
    alpine_peaks = (north_rim + ne_massif) * (1.0 - arena_clear) * sstep(0.68, 0.92, land_val)

    # Suturas Oeste (contra Mata) e Sul (cavalgamento sobre Planalto) contínuas e sem serrilhado caótico
    west_lip = (
        (1.55 + 0.40 * ridged(x, y, 15.0, octaves=2, seed=141))
        * np.exp(-0.5 * ((wx - (geleira_w_line + 1.8)) / 1.45) ** 2)
        * (1.0 - 0.85 * arena_clear)
    )
    south_overthrust = (
        sstep(16.0, 22.0, wx)
        * (1.85 + 0.45 * ridged(x, y, 16.0, octaves=2, seed=143))
        * np.exp(-0.5 * ((wy - (geleira_s_line + 1.8)) / 1.50) ** 2)
    )
    h_geleira = glacial_base + rings_carve + alpine_peaks + west_lip + south_overthrust

    # [R1 · Planalto da Alvorada] Campos abertos + terraços leste + mesas recortadas com satélites + gargantas secas
    rolling_plains = 4.35 + 0.28 * fbm(x, y, 24.0, octaves=2, seed=151) + 0.14 * ridged(x * 0.7, y * 1.3, 20.0, octaves=2, seed=157)
    east_slope = 4.65 - 0.095 * np.maximum(0.0, wx - 70.0) + 0.65 * fbm(wx, wy, 20.0, octaves=2, seed=167)
    east_terraces = terrace(east_slope, step=1.45, sharpness=0.86)
    w_east_terrace = sstep(63.0, 72.0, wx)
    base_alvorada = rolling_plains * (1.0 - w_east_terrace) + east_terraces * w_east_terrace

    # Costa leste recortada (promontórios altos alternando com enseadas/patamares baixos antes do mar)
    cove_band = sstep(80.0, 89.0, wx) * sstep(-8.0, -3.0, wy) * sstep(36.0, 31.0, wy)
    cove_wave = 0.5 + 0.5 * np.sin(wy * 0.42 + 1.4 * fbm(wx, wy, 14.0, octaves=2, seed=171))
    cove_bench_w = cove_band * sstep(0.50, 0.74, cove_wave)
    cove_target = 1.05 + 0.45 * fbm(x, y, 12.0, octaves=2, seed=175)
    base_alvorada = base_alvorada * (1.0 - 0.85 * cove_bench_w) + cove_target * (0.85 * cove_bench_w)

    # Mesas principais recortadas por harmônicos angulares + esporões rochosos (preservando topo amplo plano)
    ang_w = np.arctan2(wy - 24.5, wx - 47.0)
    d_mesa_w = np.hypot((wx - 47.0) / 13.5, (wy - 24.5) / 8.8)
    w_mod = 1.0 + 0.16 * np.cos(ang_w * 3.0 + 0.6) + 0.09 * np.sin(ang_w * 5.0 - 1.1) + 0.12 * (ridged(wx, wy, 12.0, octaves=2, seed=159) - 0.35)
    d_mesa_w_mod = d_mesa_w / np.maximum(0.65, w_mod)
    mesa_w = 2.0 * sstep(1.04, 0.90, d_mesa_w_mod) + 0.95 * sstep(0.64, 0.50, d_mesa_w_mod)

    rx_e = (wx - 81.0) * math.cos(0.22) + (wy - 23.5) * math.sin(0.22)
    ry_e = -(wx - 81.0) * math.sin(0.22) + (wy - 23.5) * math.cos(0.22)
    ang_e = np.arctan2(ry_e, rx_e)
    d_mesa_e = np.hypot(rx_e / 18.5, ry_e / 11.5)
    e_mod = 1.0 + 0.18 * np.cos(ang_e * 4.0 - 0.4) + 0.10 * np.sin(ang_e * 7.0 + 0.9) + 0.14 * (ridged(wx, wy, 13.0, octaves=2, seed=163) - 0.35)
    d_mesa_e_mod = d_mesa_e / np.maximum(0.62, e_mod)
    mesa_e = 3.2 * sstep(1.04, 0.91, d_mesa_e_mod) + 2.75 * sstep(0.70, 0.57, d_mesa_e_mod)

    # 2 Mesas satélites menores
    ang_sw = np.arctan2(wy - 27.0, wx - 34.0)
    d_sat_w = np.hypot((wx - 34.0) / 5.6, (wy - 27.0) / 4.1) / (1.0 + 0.14 * np.cos(ang_sw * 4.0 + 0.5))
    sat_w = 1.75 * sstep(1.05, 0.86, d_sat_w)

    ang_ss = np.arctan2(wy - 13.0, wx - 65.0)
    d_sat_s = np.hypot((wx - 65.0) / 6.3, (wy - 13.0) / 4.4) / (1.0 + 0.15 * np.sin(ang_ss * 3.0 - 0.3))
    sat_s = 1.9 * sstep(1.05, 0.86, d_sat_s)

    # 3 Gargantas secas esculpidas no setor S/SE + rebordo elevado na escarpa sul (frente à Bastilha)
    gully_w = 2.0 * sstep(2.2, 0.55, polyline_dist_np(wx, wy, [(27.0, 8.0), (32.0, 0.0), (35.0, -8.0)]))
    gully_c = 2.4 * sstep(2.4, 0.60, polyline_dist_np(wx, wy, [(53.0, 12.0), (61.0, 4.0), (68.0, -5.0)]))
    gully_e = 2.7 * sstep(2.6, 0.65, polyline_dist_np(wx, wy, [(77.0, 12.0), (90.0, 8.0), (102.0, 4.0)]))
    gullies = np.maximum.reduce([gully_w, gully_c, gully_e])
    south_rim_lip = 1.15 * np.exp(-0.5 * ((wy - (alvorada_s_line + 1.85)) / 1.35) ** 2) * sstep(24.0, 32.0, wx)

    h_alvorada = base_alvorada + mesa_w + mesa_e + sat_w + sat_s + south_rim_lip - gullies

    # [R3 · Bastilha da Forja e Cânions] 3 platôs de fundação + cânion verticalizado em 3 níveis + 4 cabeceiras planas de viaduto
    coast_safe_f = sstep(0.66, 0.90, land_val)
    forge_struct = 4.55 + 1.25 * (0.5 + 0.5 * fbm(x, y, 26.0, octaves=2, seed=173)) + 0.35 * ridged(x, y, 18.0, octaves=2, seed=181)
    forge_benches = terrace(forge_struct, step=1.30, sharpness=0.88)

    # 3 Grandes Platôs Planos de Fundação (Bastião Oeste, Bastião Norte e Terraço Leste das Forjas / Spawns 21..30)
    bastion_defs = (
        (-9.5, -24.5, 11.5, 8.8, 4.95),  # Bastião Oeste (recepção da Salina)
        (25.5, -14.5, 8.8, 5.2, 5.55),   # Bastião Central-Norte
        (52.0, -20.5, 12.0, 8.2, 4.85),  # Terraço Leste das Forjas (spawns x=50..58, y=-22..-19)
    )
    bastion_w_sum = np.zeros_like(x)
    bastion_target = np.zeros_like(x)
    for fcx, fcy, frx, fry, fz in bastion_defs:
        df = np.maximum(np.abs(wx - fcx) / frx, np.abs(wy - fcy) / fry) * 0.55 + np.hypot((wx - fcx) / frx, (wy - fcy) / fry) * 0.45
        wf = sstep(1.12, 0.82, df)
        bastion_target += wf * fz
        bastion_w_sum += wf
    bastion_blend = np.clip(bastion_w_sum, 0.0, 1.0)
    bastion_avg = np.where(bastion_w_sum > 1e-6, bastion_target / np.maximum(1e-6, bastion_w_sum), forge_benches)
    west_escarp_lip = 0.85 * np.exp(-0.5 * ((wx - (salina_e_line + 2.1)) / 1.6) ** 2) * coast_safe_f
    upper_forge = forge_benches * (1.0 - bastion_blend) + bastion_avg * bastion_blend + west_escarp_lip

    # Eixo do Grande Cânion (cabeceira seca norte y=-14.5..-32 -> fiorde marinho sul y<-33)
    cx_can = wx * 0.88 + x * 0.12
    cy_can = wy * 0.88 + y * 0.12
    canyon_pts = [(14.5, -14.5), (21.5, -22.0), (26.5, -29.5), (25.0, -38.0), (21.0, -47.5), (18.0, -56.0)]
    d_canyon = polyline_dist_np(cx_can, cy_can, canyon_pts)

    # 3 Níveis verticais nas paredes do cânion: Borda Superior -> Terraço Intermediário (+2.55 m) -> Cais/Piso Seco (+0.42 m)
    outer_w = 10.2 + 1.8 * sstep(-24.0, -46.0, y)
    mid_w = 5.8 + 1.4 * sstep(-24.0, -46.0, y)
    in_mid_tier = sstep(outer_w + 0.9, outer_w - 0.8, d_canyon) * sstep(-12.5, -15.0, y)
    in_inner_gorge = sstep(mid_w + 0.85, mid_w - 0.75, d_canyon) * sstep(-13.5, -16.0, y)
    in_drain_trench = sstep(2.1, 1.1, d_canyon) * sstep(-16.5, -19.5, y)

    mid_ledge_h = 2.55 + 0.08 * fbm(x, y, 16.0, octaves=2, seed=185)
    lower_quay_h = 0.42 - 0.65 * sstep(-31.5, -37.0, y)
    trench_h = -0.35 - 1.85 * sstep(-31.5, -36.5, y)

    canyon_carved = upper_forge * (1.0 - in_mid_tier) + mid_ledge_h * in_mid_tier
    canyon_carved = canyon_carved * (1.0 - in_inner_gorge) + lower_quay_h * in_inner_gorge
    canyon_carved = canyon_carved * (1.0 - in_drain_trench) + trench_h * in_drain_trench

    # 4 Cabeceiras planas e simétricas para os 2 futuros viadutos (assentadas em rocha firme dos flancos O/E)
    abut_defs = (
        (18.0, -28.0, 4.2, 3.5, 5.25),  # Viaduto Norte - Cabeceira Oeste
        (37.0, -33.0, 4.4, 3.6, 5.25),  # Viaduto Norte - Cabeceira Leste
        (5.5, -42.5, 4.4, 3.6, 4.45),   # Viaduto Sul - Cabeceira Oeste
        (36.5, -46.0, 4.5, 3.8, 4.45),  # Viaduto Sul - Cabeceira Leste
    )
    abut_w = np.zeros_like(x)
    abut_z = np.zeros_like(x)
    keep_chasm_open = sstep(3.8, 5.4, d_canyon)
    for ax_c, ay_c, arx, ary, az_c in abut_defs:
        da = np.maximum(np.abs(x - ax_c) / arx, np.abs(y - ay_c) / ary) * 0.65 + np.hypot((x - ax_c) / arx, (y - ay_c) / ary) * 0.35
        wa = sstep(1.08, 0.80, da) * keep_chasm_open * coast_safe_f
        abut_z = np.where(wa > abut_w, az_c, abut_z)
        abut_w = np.maximum(abut_w, wa)

    h_bastilha = canyon_carved * (1.0 - abut_w) + abut_z * abut_w

    # [R7 · Cicatriz da Colisão] Caldeira jogável em 2 níveis + brecha WNW + 2 platôs externos + 4 fendas largas + sutura norte limpa
    coast_safe_c = sstep(0.68, 0.92, land_val)
    cx_cal, cy_cal = 83.0, -44.5
    dx_c = (wx - cx_cal) / 1.10
    dy_c = wy - cy_cal
    r_cal = np.hypot(dx_c, dy_c)
    ang_cal = np.arctan2(dy_c, dx_c)

    # 2 Platôs firmes fora da caldeira (Recepção NW vinda da Bastilha e Vigia NE)
    cic_plat_defs = (
        (59.5, -36.5, 8.2, 5.8, 4.15),  # Platô NW (recepção de bastilha_trails[5])
        (99.5, -33.0, 8.8, 6.2, 4.80),  # Platô NE (Vigia das Cinzas)
    )
    plat_clear = np.zeros_like(x)
    plat_target = np.zeros_like(x)
    plat_w_sum = np.zeros_like(x)
    for pcx, pcy, prx, pry, pz in cic_plat_defs:
        ang_p = np.arctan2(wy - pcy, wx - pcx)
        dp = np.hypot((wx - pcx) / prx, (wy - pcy) / pry) / (1.0 + 0.12 * np.cos(ang_p * 3.0 + 0.5))
        wp = sstep(1.15, 0.78, dp)
        plat_clear = np.maximum(plat_clear, sstep(1.28, 0.88, dp))
        plat_target += wp * pz
        plat_w_sum += wp

    # Brecha Oeste-Noroeste abrindo o anel da caldeira rumo a (60, -36.5)
    d_ang_breach = np.abs(np.arctan2(np.sin(ang_cal - 2.78), np.cos(ang_cal - 2.78)))
    breach_mask = sstep(0.44, 0.18, d_ang_breach) * sstep(8.5, 13.5, r_cal) * sstep(35.0, 26.0, r_cal)

    # Sutura Norte limpa contra a Bastilha + cristas da caldeira sem serrilhado triangular
    suture_trench = 1.95 * np.exp(-0.5 * ((wy - cicatriz_n_line) / 1.45) ** 2) * (1.0 - plat_clear)
    suture_upthrust = (
        (2.2 + 1.1 * ridged(x, y, 14.0, octaves=2, seed=211))
        * np.exp(-0.5 * ((wy - (cicatriz_n_line - 3.0)) / 2.0) ** 2)
        * coast_safe_c
        * (1.0 - plat_clear)
    )
    rim_suppress = coast_safe_c * (1.0 - 0.92 * breach_mask) * (1.0 - plat_clear)
    outer_shatter = (1.5 + 1.9 * ridged(x, y, 15.0, octaves=2, seed=223)) * sstep(16.5, 23.5, r_cal) * rim_suppress
    rim_1 = (4.1 + 1.7 * ridged(x, y, 14.5, octaves=2, seed=229)) * np.exp(-0.5 * ((r_cal - 21.5) / 3.4) ** 2) * rim_suppress
    rim_2 = (2.0 + 0.8 * ridged(x, y, 16.0, octaves=2, seed=231)) * np.exp(-0.5 * ((r_cal - 31.0) / 3.2) ** 2) * rim_suppress

    # 4 Fendas tectônicas radiais largas e legíveis no anel externo
    d_rifts = np.minimum.reduce([
        polyline_dist_np(wx, wy, [(69.0, -52.0), (57.0, -57.5), (46.0, -61.0)]),
        polyline_dist_np(wx, wy, [(81.0, -59.5), (79.0, -65.5)]),
        polyline_dist_np(wx, wy, [(96.5, -53.5), (107.5, -59.5)]),
        polyline_dist_np(wx, wy, [(101.5, -44.0), (114.0, -45.5)]),
    ])
    fissures = 2.35 * sstep(2.5, 0.75, d_rifts) * (1.0 - plat_clear)

    cic_outer_raw = np.maximum(0.55, 3.35 + outer_shatter + rim_1 + rim_2 - fissures - suture_trench + suture_upthrust)
    plat_blend = np.clip(plat_w_sum, 0.0, 1.0)
    plat_avg = np.where(plat_w_sum > 1e-6, plat_target / np.maximum(1e-6, plat_w_sum), cic_outer_raw)
    h_cicatriz_outer = cic_outer_raw * (1.0 - plat_blend) + plat_avg * plat_blend

    # Interior da Caldeira em 2 níveis: patamar intermediário (+3.80 m) + arena ampla (+1.25 m) + pedestal central plano (+2.05 m)
    epicenter_pad = 0.80 * sstep(4.3, 3.1, r_cal)
    inner_arena = 1.25 + epicenter_pad + 0.08 * fbm(x, y, 14.0, octaves=2, seed=233)
    mid_ring_bench = 3.80 + 0.10 * fbm(x, y, 18.0, octaves=2, seed=237)
    w_inner_arena = sstep(13.0, 11.4, r_cal)
    caldera_interior = mid_ring_bench * (1.0 - w_inner_arena) + inner_arena * w_inner_arena
    in_caldera = sstep(19.2, 16.8, r_cal)
    h_cicatriz = h_cicatriz_outer * (1.0 - in_caldera) + caldera_interior * in_caldera

    # --- Composição tectônica direta (sem faixa larga de transição!) ---
    h = (
        w_conv * h_conv
        + w_salina * h_salina
        + w_bosques * h_bosques
        + w_mata * h_mata
        + w_geleira * h_geleira
        + w_alvorada * h_alvorada
        + w_bastilha * h_bastilha
        + w_cicatriz * h_cicatriz
    )

    # Passagens estreitas abrindo limpo o anel de Convergenia (sem lombada residual na entrada)
    passes = [
        ([(0.0, 0.0), (19.0, 13.5), (33.0, 17.0), (46.0, 19.0)], 2.6, 0.0, 4.3),
        ([(0.0, 0.0), (9.0, 21.0), (15.0, 35.0), (20.5, 40.0)], 2.5, 0.0, 6.15),
        ([(0.0, 0.0), (-11.5, 16.5), (-21.0, 22.0)], 2.45, 0.0, 3.45),
        ([(0.0, 0.0), (-21.0, 6.5), (-40.0, 11.5), (-53.5, 15.5)], 2.45, 0.0, 3.65),
        ([(0.0, 0.0), (-21.0, -7.0), (-32.0, -11.0)], 2.5, 0.0, -0.55),
        ([(0.0, 0.0), (16.0, -9.5), (35.0, -15.5), (48.0, -19.5)], 2.5, 0.0, 4.85),
    ]
    for pts, pw, z_start, z_end in passes:
        d_pass = polyline_dist_np(x * 0.75 + wx * 0.25, y * 0.75 + wy * 0.25, pts)
        ax, ay = pts[0]
        bx, by = pts[-1]
        t_prog = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (max(1.0, (bx - ax) ** 2 + (by - ay) ** 2)), 0.0, 1.0)
        pass_h = z_start + (z_end - z_start) * sstep(0.18, 0.92, t_prog)
        w_p = sstep(pw + 1.8, pw - 0.5, d_pass)
        h = h * (1.0 - w_p) + pass_h * w_p

    # Rampas e passagens esculpidas de Planalto da Alvorada (jogabilidade entre níveis e fronteiras N/S)
    alvorada_trails = [
        ([(42.0, 18.0, 4.35), (45.0, 21.5, 5.75), (48.0, 24.0, 7.10), (56.0, 24.0, 6.35), (64.0, 23.0, 6.60), (73.0, 23.5, 10.10)], 2.25),
        ([(35.0, 24.0, 4.50), (38.0, 32.0, 5.35), (40.0, 40.0, 6.40)], 2.20),
        ([(42.0, 14.0, 4.30), (47.0, 5.0, 4.48), (50.0, -4.0, 4.65), (49.0, -15.0, 4.85)], 2.15),
    ]
    tx_trail = x * 0.72 + wx * 0.28
    ty_trail = y * 0.72 + wy * 0.28
    for trail_pts, tw in alvorada_trails:
        d_tr, z_tr = polyline_track_np(tx_trail, ty_trail, trail_pts)
        w_tr = sstep(tw + 2.1, tw - 0.35, d_tr)
        h = h * (1.0 - w_tr) + z_tr * w_tr

    # Corredores glaciais largos da Geleira do Relógio Parado (ligando Passagem Norte, 3 arenas e Mata das Feras)
    geleira_trails = [
        ([(40.0, 40.0, 6.40), (41.2, 43.5, 6.85), (42.5, 46.8, 6.85)], 2.60),
        ([(20.5, 40.0, 6.15), (24.5, 45.2, 6.85), (33.5, 47.2, 7.20), (42.5, 48.0, 6.85), (51.5, 46.0, 7.20), (60.5, 44.0, 6.85)], 2.55),
        ([(18.5, 38.5, 6.10), (8.5, 39.5, 5.10), (-1.5, 40.5, 4.25)], 2.35),
    ]
    for trail_pts, tw in geleira_trails:
        d_tr, z_tr = polyline_track_np(tx_trail, ty_trail, trail_pts)
        w_tr = sstep(tw + 2.2, tw - 0.4, d_tr)
        h = h * (1.0 - w_tr) + z_tr * w_tr

    # Trilhas orgânicas e vau fluvial da Mata das Feras (Clareiras <-> Bosques Micóticos e Geleira)
    mata_trails = [
        ([(-21.5, 22.5, 3.45), (-27.0, 27.0, 4.00), (-32.0, 31.5, 4.45), (-43.0, 32.5, 4.50), (-53.5, 33.0, 4.65)], 2.35),
        ([(-21.0, 22.5, 3.45), (-17.2, 26.8, 2.15), (-14.2, 29.8, 1.45), (-10.2, 33.0, 3.20), (-5.5, 35.5, 4.25), (-1.5, 40.5, 4.25)], 2.25),
    ]
    for trail_pts, tw in mata_trails:
        d_tr, z_tr = polyline_track_np(tx_trail, ty_trail, trail_pts)
        w_tr = sstep(tw + 2.1, tw - 0.35, d_tr)
        h = h * (1.0 - w_tr) + z_tr * w_tr

    # Trilhas sinuosas dos Bosques Micóticos de Umbria (Mata <-> 3 Bacias <-> Península Oeste e descida à Salina)
    bosques_trails = [
        ([(-53.5, 33.0, 4.65), (-59.0, 31.0, 4.65), (-56.8, 23.0, 4.10), (-55.5, 16.0, 3.65), (-68.5, 19.8, 3.45), (-83.5, 22.5, 3.20)], 2.40),
        ([(-59.5, 15.2, 3.60), (-62.0, 8.2, 2.15), (-63.8, 1.8, 0.50), (-65.0, -4.5, -0.50)], 2.15),
    ]
    for trail_pts, tw in bosques_trails:
        d_tr, z_tr = polyline_track_np(tx_trail, ty_trail, trail_pts)
        w_tr = sstep(tw + 2.1, tw - 0.35, d_tr)
        h = h * (1.0 - w_tr) + z_tr * w_tr

    # Conexões da Salina das Miragens (recepção suave dos Bosques e rampa sudeste até a Bastilha da Forja)
    salina_trails = [
        ([(-65.0, -4.5, -0.50), (-64.2, -8.0, -0.55)], 2.15),
        ([(-32.0, -11.0, -0.55), (-27.5, -18.5, -0.45), (-22.0, -22.5, 1.85), (-15.5, -25.0, 4.95)], 2.25),
    ]
    for trail_pts, tw in salina_trails:
        d_tr, z_tr = polyline_track_np(tx_trail, ty_trail, trail_pts)
        w_tr = sstep(tw + 2.1, tw - 0.35, d_tr)
        h = h * (1.0 - w_tr) + z_tr * w_tr

    # Malha viária de engenharia da Bastilha da Forja (ligando Bastiões, 4 Cabeceiras, Rampa Interna dos 3 Níveis e Cicatriz)
    bastilha_trails = [
        ([(-15.5, -25.0, 4.95), (-9.5, -24.5, 4.95), (4.5, -26.0, 5.10), (17.2, -28.0, 5.25)], 2.25),
        ([(-6.0, -28.0, 4.85), (0.0, -36.0, 4.55), (5.2, -42.0, 4.45)], 2.15),
        ([(8.5, -24.0, 5.05), (13.2, -19.8, 2.55), (17.2, -17.5, 0.45), (22.2, -19.5, 2.55), (30.5, -21.2, 4.95)], 2.05),
        ([(37.2, -33.0, 5.25), (43.5, -27.5, 5.00), (50.0, -20.5, 4.85), (49.0, -15.0, 4.85)], 2.30),
        ([(43.5, -27.5, 5.00), (40.0, -39.5, 4.65), (36.8, -45.5, 4.45)], 2.10),
        ([(46.5, -25.0, 4.85), (52.5, -30.5, 4.40), (58.5, -35.5, 4.15)], 2.25),
    ]
    for trail_pts, tw in bastilha_trails:
        d_tr, z_tr = polyline_track_np(tx_trail, ty_trail, trail_pts)
        w_tr = sstep(tw + 1.9, tw - 0.35, d_tr)
        h = h * (1.0 - w_tr) + z_tr * w_tr

    # Rotas da Cicatriz da Colisão (Platô NW -> Brecha WNW -> Arena da Caldeira e Arco Norte até Platô NE)
    cicatriz_trails = [
        ([(58.5, -35.5, 4.15), (61.5, -37.0, 4.15), (68.0, -39.5, 3.80), (74.0, -41.8, 1.30), (78.5, -43.2, 1.25)], 2.45),
        ([(61.5, -36.0, 4.15), (76.0, -26.5, 4.55), (90.0, -28.0, 4.70), (99.5, -33.0, 4.80)], 2.25),
    ]
    for trail_pts, tw in cicatriz_trails:
        d_tr, z_tr = polyline_track_np(tx_trail, ty_trail, trail_pts)
        w_tr = sstep(tw + 2.0, tw - 0.35, d_tr)
        h = h * (1.0 - w_tr) + z_tr * w_tr

    # Garantir piso perfeitamente plano em Convergenia (r <= 18.2 m) e pontos interativos do contrato
    flat_core = np.maximum.reduce(
        [
            sstep(19.0, 17.5, oct_r),
            sstep(5.0, 3.2, np.hypot(x - 20.0, y - 15.0)),
            sstep(5.0, 3.2, np.hypot(x, y - 20.0)),
        ]
    )
    h = h * (1.0 - flat_core)

    # Falésias costeiras íngremes e bem definidas (transição estreita junto à linha da costa F = 0.47..0.75)
    coast_t = sstep(0.47, 0.75, land_val)
    h = np.maximum(-2.55, SEA_LEVEL + (h - SEA_LEVEL) * coast_t)
    h = np.where(flat_core > 0.96, 0.0, h)
    return h


# ---------------- Construção da Malha de Alta Definição + Auto-Sharp ----------------

def create_materials() -> list[bpy.types.Material]:
    mats: list[bpy.types.Material] = []
    for name, hex_c, metallic, rough in SCULPT_MATERIALS:
        lin = hex_to_linear(hex_c)
        mat = bpy.data.materials.new(name=name)
        mat.use_nodes = True
        mat.diffuse_color = lin
        bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        bsdf.inputs["Base Color"].default_value = lin
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = rough
        mats.append(mat)
    return mats


def clear_scene() -> None:
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in list(bpy.data.meshes):
        bpy.data.meshes.remove(mesh, do_unlink=True)
    for mat in list(bpy.data.materials):
        bpy.data.materials.remove(mat, do_unlink=True)
    for cam in list(bpy.data.cameras):
        bpy.data.cameras.remove(cam, do_unlink=True)
    for light in list(bpy.data.lights):
        bpy.data.lights.remove(light, do_unlink=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)


def build_continent_mesh(field: np.ndarray, fx0: float, fy0: float, fine_step: float, mats: list[bpy.types.Material]) -> bpy.types.Object:
    nx = int(round((X_MAX - X_MIN) / GRID_STEP)) + 1
    ny = int(round((Y_MAX - Y_MIN) / GRID_STEP)) + 1

    xs_1d = X_MIN + np.arange(nx, dtype=np.float64) * GRID_STEP
    ys_1d = Y_MIN + np.arange(ny, dtype=np.float64) * GRID_STEP
    xx, yy = np.meshgrid(xs_1d, ys_1d)
    f_grid = sample_field_np(field, fx0, fy0, fine_step, xx, yy)
    z_grid = compute_heights_np(xx, yy, f_grid)

    f_list = f_grid.tolist()
    z_list = z_grid.tolist()

    bm = bmesh.new()
    vert_cache: dict[tuple, bmesh.types.BMVert] = {}
    edge_verts: list[bmesh.types.BMVert] = []

    def get_corner(i: int, j: int) -> bmesh.types.BMVert:
        key = (0, i, j)
        v = vert_cache.get(key)
        if v is None:
            v = bm.verts.new((X_MIN + i * GRID_STEP, Y_MIN + j * GRID_STEP, z_list[j][i]))
            vert_cache[key] = v
        return v

    def get_edge(kind: int, i: int, j: int, fa: float, fb: float) -> bmesh.types.BMVert:
        key = (kind, i, j)
        v = vert_cache.get(key)
        if v is None:
            t = 0.5 if abs(fb - fa) < 1e-6 else (0.5 - fa) / (fb - fa)
            t = max(0.08, min(0.92, t))
            if kind == 1:
                xm = X_MIN + (i + t) * GRID_STEP
                ym = Y_MIN + j * GRID_STEP
            else:
                xm = X_MIN + i * GRID_STEP
                ym = Y_MIN + (j + t) * GRID_STEP
            v = bm.verts.new((xm, ym, SEA_LEVEL))
            vert_cache[key] = v
            edge_verts.append(v)
        return v

    def add_poly(verts: list[bmesh.types.BMVert]) -> None:
        clean: list[bmesh.types.BMVert] = []
        for v in verts:
            if not clean or clean[-1] != v:
                clean.append(v)
        if len(clean) >= 3 and clean[0] == clean[-1]:
            clean.pop()
        if len(clean) >= 3:
            try:
                bm.faces.new(clean)
            except ValueError:
                pass

    for j in range(ny - 1):
        row0 = f_list[j]
        row1 = f_list[j + 1]
        for i in range(nx - 1):
            f0 = row0[i]
            f1 = row0[i + 1]
            f2 = row1[i + 1]
            f3 = row1[i]
            mask = (1 if f0 >= 0.5 else 0) | (2 if f1 >= 0.5 else 0) | (4 if f2 >= 0.5 else 0) | (8 if f3 >= 0.5 else 0)
            if mask == 0:
                continue

            if mask == 15:
                add_poly([get_corner(i, j), get_corner(i + 1, j), get_corner(i + 1, j + 1), get_corner(i, j + 1)])
                continue

            c0 = lambda: get_corner(i, j)
            c1 = lambda: get_corner(i + 1, j)
            c2 = lambda: get_corner(i + 1, j + 1)
            c3 = lambda: get_corner(i, j + 1)
            e0 = lambda: get_edge(1, i, j, f0, f1)
            e1 = lambda: get_edge(2, i + 1, j, f1, f2)
            e2 = lambda: get_edge(1, i, j + 1, f3, f2)
            e3 = lambda: get_edge(2, i, j, f0, f3)

            if mask == 1:
                add_poly([c0(), e0(), e3()])
            elif mask == 2:
                add_poly([e0(), c1(), e1()])
            elif mask == 4:
                add_poly([e1(), c2(), e2()])
            elif mask == 8:
                add_poly([e3(), e2(), c3()])
            elif mask == 3:
                add_poly([c0(), c1(), e1(), e3()])
            elif mask == 6:
                add_poly([e0(), c1(), c2(), e2()])
            elif mask == 12:
                add_poly([e3(), e1(), c2(), c3()])
            elif mask == 9:
                add_poly([c0(), e0(), e2(), c3()])
            elif mask == 7:
                add_poly([c0(), c1(), c2(), e2(), e3()])
            elif mask == 11:
                add_poly([c0(), c1(), e1(), e2(), c3()])
            elif mask == 13:
                add_poly([c0(), e0(), e1(), c2(), c3()])
            elif mask == 14:
                add_poly([e0(), c1(), c2(), c3(), e3()])
            elif mask == 5:
                if 0.25 * (f0 + f1 + f2 + f3) >= 0.5:
                    add_poly([c0(), e0(), e1(), c2(), e2(), e3()])
                else:
                    add_poly([c0(), e0(), e3()])
                    add_poly([e1(), c2(), e2()])
            elif mask == 10:
                if 0.25 * (f0 + f1 + f2 + f3) >= 0.5:
                    add_poly([e0(), c1(), e1(), e2(), c3(), e3()])
                else:
                    add_poly([e0(), c1(), e1()])
                    add_poly([e3(), e2(), c3()])

    bm.verts.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.faces.ensure_lookup_table()

    # Suavização tangencial dos vértices da linha costeira (remove qualquer serrilhado diagonal da grade)
    boundary_edges = [e for e in bm.edges if e.is_boundary]
    b_neighbors: dict[bmesh.types.BMVert, list[bmesh.types.BMVert]] = {}
    for e in boundary_edges:
        v0, v1 = e.verts[0], e.verts[1]
        b_neighbors.setdefault(v0, []).append(v1)
        b_neighbors.setdefault(v1, []).append(v0)

    for _ in range(3):
        updates: list[tuple[bmesh.types.BMVert, float, float]] = []
        for v, nbs in b_neighbors.items():
            if len(nbs) == 2:
                mx = 0.5 * (nbs[0].co.x + nbs[1].co.x)
                my = 0.5 * (nbs[0].co.y + nbs[1].co.y)
                updates.append((v, v.co.x * 0.55 + mx * 0.45, v.co.y * 0.55 + my * 0.45))
        for v, nx_c, ny_c in updates:
            v.co.x = nx_c
            v.co.y = ny_c

    # Recalcular Z exato em todos os vértices de borda/aresta após suavização XY
    z_recalc = list({*edge_verts, *b_neighbors.keys()})
    if z_recalc:
        bx_arr = np.array([v.co.x for v in z_recalc], dtype=np.float64)
        by_arr = np.array([v.co.y for v in z_recalc], dtype=np.float64)
        bf_arr = sample_field_np(field, fx0, fy0, fine_step, bx_arr, by_arr)
        bz_arr = compute_heights_np(bx_arr, by_arr, bf_arr)
        for v, zv in zip(z_recalc, bz_arr.tolist()):
            v.co.z = zv

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    # Saia costeira inclinada em 2 anéis até o leito marinho (-2.75 m)
    boundary_verts = list(b_neighbors.keys())
    out_dir: dict[bmesh.types.BMVert, Vector] = {}
    for v in boundary_verts:
        acc = Vector((0.0, 0.0, 0.0))
        for e in v.link_edges:
            if not e.is_boundary or not e.link_faces:
                continue
            other = e.other_vert(v)
            f = e.link_faces[0]
            edge_xy = Vector((other.co.x - v.co.x, other.co.y - v.co.y, 0.0))
            if edge_xy.length < 1e-6:
                continue
            perp = Vector((edge_xy.y, -edge_xy.x, 0.0)).normalized()
            f_center = f.calc_center_median()
            to_face = Vector((f_center.x - v.co.x, f_center.y - v.co.y, 0.0))
            if perp.dot(to_face) > 0:
                perp = -perp
            acc += perp
        if acc.length < 1e-6:
            acc = Vector((v.co.x, v.co.y, 0.0))
        out_dir[v] = acc.normalized() if acc.length > 1e-6 else Vector((1.0, 0.0, 0.0))

    ring1: dict[bmesh.types.BMVert, bmesh.types.BMVert] = {}
    ring2: dict[bmesh.types.BMVert, bmesh.types.BMVert] = {}
    for v in boundary_verts:
        d = out_dir[v]
        z1 = max(-2.45, min(v.co.z - 0.35, -1.85))
        ring1[v] = bm.verts.new((v.co.x + d.x * 0.32, v.co.y + d.y * 0.32, z1))
        ring2[v] = bm.verts.new((v.co.x + d.x * 0.75, v.co.y + d.y * 0.75, -2.75))

    skirt_faces: set[bmesh.types.BMFace] = set()
    for e in boundary_edges:
        v0, v1 = e.verts[0], e.verts[1]
        if e.link_faces:
            f = e.link_faces[0]
            loops = list(f.verts)
            idx0 = loops.index(v0)
            va, vb = (v1, v0) if loops[(idx0 + 1) % len(loops)] == v1 else (v0, v1)
        else:
            va, vb = v0, v1
        f1 = bm.faces.new((va, vb, ring1[vb], ring1[va]))
        f2 = bm.faces.new((ring1[va], ring1[vb], ring2[vb], ring2[va]))
        skirt_faces.add(f1)
        skirt_faces.add(f2)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=bm.faces, quad_method="BEAUTY", ngon_method="BEAUTY")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    # Sombreamento suave (Smooth Shading) nas planícies/colinas + vincos vivos (Sharp Edges) em escarpas > 33°
    cos_sharp = math.cos(math.radians(33.0))
    for f in bm.faces:
        f.smooth = True
        c = f.calc_center_median()
        f.material_index = 1 if (f in skirt_faces or c.z < -1.72) else 0

    for e in bm.edges:
        if len(e.link_faces) == 2:
            e.smooth = e.link_faces[0].normal.dot(e.link_faces[1].normal) >= cos_sharp
        else:
            e.smooth = False

    loose = [v for v in bm.verts if not v.link_faces]
    if loose:
        bmesh.ops.delete(bm, geom=loose, context="VERTS")

    non_manifold = sum(1 for e in bm.edges if not e.is_manifold and not e.is_boundary)
    sharp_count = sum(1 for e in bm.edges if not e.smooth)

    mesh = bpy.data.meshes.new("Continente_Base")
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new("Continente_Base", mesh)
    bpy.context.scene.collection.objects.link(obj)
    for m in mats:
        obj.data.materials.append(m)

    print(
        f"MESH Continente_Base (Master Sculpt): verts={len(mesh.vertices)}, tris={len(mesh.polygons)}, "
        f"sharp_edges={sharp_count}, non_manifold={non_manifold}"
    )
    return obj


def setup_scene_and_viewport() -> None:
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    # Iluminação rasante principal + preenchimento suave para destacar falésias, cânions e suturas
    sun_key = bpy.data.lights.new("Sun_Key", type="SUN")
    sun_key.energy = 3.1
    sun_key.angle = math.radians(2.5)
    key_obj = bpy.data.objects.new("Sun_Key", sun_key)
    scene.collection.objects.link(key_obj)
    key_obj.rotation_euler = (math.radians(54), math.radians(18), math.radians(-42))

    sun_fill = bpy.data.lights.new("Sun_Fill", type="SUN")
    sun_fill.energy = 0.85
    sun_fill.color = (0.82, 0.90, 1.0)
    fill_obj = bpy.data.objects.new("Sun_Fill", sun_fill)
    scene.collection.objects.link(fill_obj)
    fill_obj.rotation_euler = (math.radians(38), math.radians(-20), math.radians(135))

    cam_data = bpy.data.cameras.new("Camera")
    cam_data.clip_end = 2000.0
    cam_data.lens = 42.0
    cam_obj = bpy.data.objects.new("Camera", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = Vector((8.0, -148.0, 108.0))
    cam_obj.rotation_euler = (Vector((4.0, -4.0, 2.0)) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    ref_col = bpy.data.collections.new("Referencias_Mapa")
    scene.collection.children.link(ref_col)

    sea_bm = bmesh.new()
    bmesh.ops.create_grid(sea_bm, x_segments=1, y_segments=1, size=1.0)
    for v in sea_bm.verts:
        v.co.x *= 142.0
        v.co.y *= 82.0
        v.co.z = SEA_LEVEL
    sea_mesh = bpy.data.meshes.new("Mar_Preview")
    sea_bm.to_mesh(sea_mesh)
    sea_bm.free()

    sea_mat = bpy.data.materials.new("mat-mar-preview")
    sea_mat.use_nodes = True
    sea_lin = hex_to_linear("#2a4354")
    sea_mat.diffuse_color = sea_lin
    bsdf = next(n for n in sea_mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = sea_lin
    bsdf.inputs["Roughness"].default_value = 0.32

    sea_obj = bpy.data.objects.new("Mar_Preview", sea_mesh)
    sea_obj.data.materials.append(sea_mat)
    ref_col.objects.link(sea_obj)

    for ref_name, img_path, z_off in (
        ("Ref_Mapa_Limites", BOUNDS_IMG, -0.05),
        ("Ref_Mapa_Tematizado", THEMED_IMG, -0.10),
    ):
        emp = bpy.data.objects.new(ref_name, None)
        emp.empty_display_type = "IMAGE"
        emp.data = bpy.data.images.load(img_path, check_existing=True)
        emp.empty_display_size = 1024.0 / PX_PER_M
        emp.location = ((512.0 - CENTER_X_PX) / PX_PER_M, (286.0 - (572.0 - CENTER_Y_TOPDOWN)) / PX_PER_M, z_off)
        emp.hide_viewport = True
        emp.hide_render = True
        ref_col.objects.link(emp)

    # Ativar Cavity (cristas + vales) nas viewports 3D abertas para leitura clara da escultura
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                for space in area.spaces:
                    if space.type == "VIEW_3D":
                        space.clip_end = 2500.0
                        space.shading.show_cavity = True
                        try:
                            space.shading.cavity_type = "BOTH"
                            space.shading.cavity_ridge_factor = 1.25
                            space.shading.cavity_valley_factor = 1.15
                        except Exception:
                            pass


def export_runtime_glb(continent_obj: bpy.types.Object, glb_path: str) -> None:
    """Exporta cópia decimada limpa (~25k tris, preservando bordas vivas) p/ manter o cliente WebGL leve."""
    os.makedirs(os.path.dirname(glb_path), exist_ok=True)
    temp_mesh = continent_obj.data.copy()
    temp_obj = bpy.data.objects.new("Continente_Base_Export", temp_mesh)
    bpy.context.scene.collection.objects.link(temp_obj)

    dec = temp_obj.modifiers.new(name="Decimate_GLB", type="DECIMATE")
    dec.ratio = 0.24
    bpy.context.view_layer.objects.active = temp_obj
    bpy.ops.object.modifier_apply(modifier=dec.name)

    bm = bmesh.new()
    bm.from_mesh(temp_obj.data)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    cos_sharp = math.cos(math.radians(33.0))
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.link_faces[0].normal.dot(e.link_faces[1].normal) >= cos_sharp
    bm.to_mesh(temp_obj.data)
    bm.free()

    temp_obj.name = "Continente_Base_GLB"
    bpy.ops.object.select_all(action="DESELECT")
    temp_obj.select_set(True)
    bpy.context.view_layer.objects.active = temp_obj

    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_texcoords=False,
        export_normals=True,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_skins=False,
        export_morph=False,
    )
    export_tris = len(temp_obj.data.polygons)
    bpy.data.objects.remove(temp_obj, do_unlink=True)
    bpy.data.meshes.remove(temp_mesh, do_unlink=True)

    with open(glb_path, "rb") as f:
        data = f.read()
    magic, version, total_len = struct.unpack_from("<III", data, 0)
    assert magic == 0x46546C67 and version == 2
    json_len, _ = struct.unpack_from("<II", data, 12)
    gltf = json.loads(data[20 : 20 + json_len].decode("utf-8"))
    assert not gltf.get("extensionsUsed") and not gltf.get("animations") and not gltf.get("cameras")
    print(f"GLB EXPORT: tris={export_tris}, bytes={total_len}, materials={[m.get('name') for m in gltf.get('materials', [])]}")


def main() -> None:
    clear_scene()
    setup_scene_and_viewport()
    field, fx0, fy0, fine_step = extract_land_field()
    mats = create_materials()
    continent_obj = build_continent_mesh(field, fx0, fy0, fine_step, mats)

    bpy.context.view_layer.update()
    xs = [v.co.x for v in continent_obj.data.vertices]
    ys = [v.co.y for v in continent_obj.data.vertices]
    zs = [v.co.z for v in continent_obj.data.vertices]
    print(
        f"BOUNDS X=[{min(xs):.2f}, {max(xs):.2f}] Y=[{min(ys):.2f}, {max(ys):.2f}] "
        f"Z=[{min(zs):.2f}, {max(zs):.2f}]"
    )

    os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
    export_runtime_glb(continent_obj, GLB_PATH)

    bpy.ops.object.select_all(action="DESELECT")
    continent_obj.select_set(True)
    bpy.context.view_layer.objects.active = continent_obj
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)


if __name__ == "__main__":
    main()

"""Gera content/sources/hero-direction-d.blend e apps/client/public/assets/night/hero.glb no Blender 5.2."""

import json
import math
import os
import struct
import sys
import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BLEND_PATH = os.path.join(ROOT_DIR, "content", "sources", "hero-direction-d.blend")
GLB_PATH = os.path.join(ROOT_DIR, "apps", "client", "public", "assets", "night", "hero.glb")

# Paleta compartilhada com apps/client/src/hero.ts (Direção D / Tratamento B).
PALETTE = [
    ("hero-0", "#346c8c", 0.0, 0.85),  # túnica, saia dividida, braçadeiras
    ("hero-1", "#e9b966", 0.0, 0.72),  # dourado: cinto, ombreiras, guardas e adornos
    ("hero-2", "#d86e4e", 0.0, 0.88),  # terracota: cachecol e capa esvoaçante
    ("hero-3", "#343a52", 0.0, 0.85),  # índigo escuro: cabelo, rabo-de-cavalo, olhos, botas
    ("hero-4", "#ce926e", 0.0, 0.82),  # pele estilizada
    ("hero-5", "#f5e2b7", 0.0, 0.75),  # creme claro: peitoral, punhos, lâminas
    ("hero-6", "#47736b", 0.0, 0.70),  # turquesa: cristal das lâminas / variante visitante
]


def hex_to_linear(hex_str: str) -> tuple[float, float, float, float]:
    h = hex_str.lstrip("#")
    rgb = [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]

    def s2l(c: float) -> float:
        return ((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92

    return (s2l(rgb[0]), s2l(rgb[1]), s2l(rgb[2]), 1.0)


def clear_scene() -> None:
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in list(bpy.data.meshes):
        bpy.data.meshes.remove(mesh, do_unlink=True)
    for mat in list(bpy.data.materials):
        bpy.data.materials.remove(mat, do_unlink=True)


def create_materials() -> dict[str, bpy.types.Material]:
    mats: dict[str, bpy.types.Material] = {}
    for name, hex_c, metallic, rough in PALETTE:
        lin = hex_to_linear(hex_c)
        mat = bpy.data.materials.new(name=name)
        if not mat.node_tree:
            mat.use_nodes = True
        mat.diffuse_color = lin
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Base Color"].default_value = lin
            bsdf.inputs["Metallic"].default_value = metallic
            bsdf.inputs["Roughness"].default_value = rough
        mats[name] = mat
    return mats


def oval_ring(cx: float, cy: float, cz: float, rx: float, ry: float, segs: int = 8, rot_x: float = 0.0) -> list[tuple[float, float, float]]:
    pts = []
    cr, sr = math.cos(rot_x), math.sin(rot_x)
    for i in range(segs):
        a = 2.0 * math.pi * i / segs
        lx = math.cos(a) * rx
        ly = math.sin(a) * ry
        pts.append((cx + lx, cy + ly * cr, cz + ly * sr))
    return pts


def make_part(
    name: str,
    pivot: tuple[float, float, float],
    mats: dict[str, bpy.types.Material],
    build_fn,
    smooth: bool = True,
) -> bpy.types.Object:
    scene = bpy.context.scene
    mesh = bpy.data.meshes.new(name)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    obj.location = Vector(pivot)
    bm = bmesh.new()
    used_mats: list[str] = []

    def mat_slot(mat_name: str) -> int:
        if mat_name not in used_mats:
            used_mats.append(mat_name)
        return used_mats.index(mat_name)

    def place(verts, center, rot, m_idx):
        rot_m = Euler(rot, "XYZ").to_matrix().to_4x4()
        loc_m = Matrix.Translation(Vector(center) - Vector(pivot))
        bmesh.ops.transform(bm, matrix=loc_m @ rot_m, verts=verts)
        for v in verts:
            for f in v.link_faces:
                f.material_index = m_idx
        return verts

    def add_box(center, size, mat_name, rot=(0.0, 0.0, 0.0), taper_top=(1.0, 1.0), taper_bot=(1.0, 1.0)):
        m_idx = mat_slot(mat_name)
        verts = bmesh.ops.create_cube(bm, size=1.0)["verts"]
        sx, sy, sz = size
        for v in verts:
            tx = taper_top[0] if v.co.z > 0 else taper_bot[0]
            ty = taper_top[1] if v.co.z > 0 else taper_bot[1]
            v.co.x *= sx * tx
            v.co.y *= sy * ty
            v.co.z *= sz
        return place(verts, center, rot, m_idx)

    def add_sphere(center, scale, mat_name, segs=10, rings=6, rot=(0.0, 0.0, 0.0)):
        m_idx = mat_slot(mat_name)
        verts = bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=0.5)["verts"]
        for v in verts:
            v.co.x *= scale[0]
            v.co.y *= scale[1]
            v.co.z *= scale[2]
        return place(verts, center, rot, m_idx)

    def add_cone(center, r_bot, r_top, height, mat_name, segs=8, scale_xy=(1.0, 1.0), rot=(0.0, 0.0, 0.0)):
        m_idx = mat_slot(mat_name)
        verts = bmesh.ops.create_cone(
            bm,
            cap_ends=True,
            cap_tris=False,
            segments=segs,
            radius1=r_bot,
            radius2=r_top,
            depth=height,
        )["verts"]
        for v in verts:
            v.co.x *= scale_xy[0]
            v.co.y *= scale_xy[1]
        return place(verts, center, rot, m_idx)

    def add_loft(sections, mat_name, closed_ends=True):
        m_idx = mat_slot(mat_name)
        ring_len = len(sections[0])
        rings = []
        pvec = Vector(pivot)
        for sec in sections:
            rings.append([bm.verts.new(Vector(pt) - pvec) for pt in sec])
        for ri in range(len(rings) - 1):
            r0, r1 = rings[ri], rings[ri + 1]
            for i in range(ring_len):
                j = (i + 1) % ring_len
                f = bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
                f.material_index = m_idx
        if closed_ends:
            f0 = bm.faces.new(tuple(reversed(rings[0])))
            f0.material_index = m_idx
            f1 = bm.faces.new(tuple(rings[-1]))
            f1.material_index = m_idx
        return [v for r in rings for v in r]

    build_fn(add_box, add_sphere, add_cone, add_loft)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    for m_name in used_mats:
        obj.data.materials.append(mats[m_name])
    for poly in mesh.polygons:
        poly.use_smooth = smooth
    return obj


def build_torso(add_box, add_sphere, _add_cone, add_loft):
    # Silhueta atlética estilizada (ombros definidos, cintura esguia, saia dividida)
    add_loft(
        [
            oval_ring(0, 0, -0.18, 0.16, 0.12, 8),
            oval_ring(0, 0, -0.02, 0.13, 0.10, 8),
            oval_ring(0, -0.01, 0.18, 0.185, 0.135, 8),
            oval_ring(0, 0, 0.36, 0.21, 0.13, 8),
        ],
        "hero-0",
    )
    # Quadril / short escuro de base
    add_sphere((0, 0, -0.17), (0.31, 0.23, 0.17), "hero-3", segs=8, rings=5)
    # Abas da saia de combate (laterais + traseira + detalhe frontal)
    add_loft(
        [
            [(-0.17, -0.10, -0.15), (-0.06, -0.11, -0.15), (-0.05, 0.10, -0.15), (-0.17, 0.09, -0.15)],
            [(-0.27, -0.13, -0.43), (-0.10, -0.15, -0.43), (-0.08, 0.15, -0.43), (-0.27, 0.14, -0.43)],
        ],
        "hero-0",
    )
    add_loft(
        [
            [(0.06, -0.11, -0.15), (0.17, -0.10, -0.15), (0.17, 0.09, -0.15), (0.05, 0.10, -0.15)],
            [(0.10, -0.15, -0.43), (0.27, -0.13, -0.43), (0.27, 0.14, -0.43), (0.08, 0.15, -0.43)],
        ],
        "hero-0",
    )
    add_loft(
        [
            [(-0.13, 0.09, -0.15), (0.13, 0.09, -0.15), (0.13, 0.13, -0.15), (-0.13, 0.13, -0.15)],
            [(-0.22, 0.18, -0.45), (0.22, 0.18, -0.45), (0.22, 0.23, -0.45), (-0.22, 0.23, -0.45)],
        ],
        "hero-0",
    )
    add_box((0, -0.115, -0.24), (0.11, 0.03, 0.16), "hero-5", rot=(-0.18, 0, 0), taper_bot=(0.45, 1.0))


def build_belt(add_box, _add_sphere, _add_cone, add_loft):
    add_loft(
        [
            oval_ring(0, 0, -0.175, 0.17, 0.128, 10),
            oval_ring(0, 0, -0.105, 0.155, 0.118, 10),
        ],
        "hero-1",
    )
    add_box((0, -0.132, -0.14), (0.085, 0.032, 0.075), "hero-1")
    add_box((0, -0.146, -0.14), (0.04, 0.02, 0.045), "hero-6")
    add_box((0.175, -0.02, -0.19), (0.065, 0.10, 0.095), "hero-2", rot=(0, -0.18, 0))


def build_emblem(add_box, _add_sphere, _add_cone, add_loft):
    # Lapela/peitoral ajustado à curvatura frontal da túnica
    add_loft(
        [
            [(-0.065, -0.125, 0.08), (0.065, -0.125, 0.08), (0.065, -0.100, 0.08), (-0.065, -0.100, 0.08)],
            [(-0.120, -0.154, 0.22), (0.120, -0.154, 0.22), (0.120, -0.128, 0.22), (-0.120, -0.128, 0.22)],
            [(-0.140, -0.146, 0.34), (0.140, -0.146, 0.34), (0.140, -0.118, 0.34), (-0.140, -0.118, 0.34)],
        ],
        "hero-5",
    )
    add_box((0, -0.160, 0.23), (0.065, 0.022, 0.085), "hero-1", rot=(-0.08, 0, 0.785))
    add_box((0, -0.168, 0.23), (0.032, 0.018, 0.045), "hero-6", rot=(-0.08, 0, 0.785))


def build_collar(_add_box, _add_sphere, _add_cone, add_loft):
    # Cachecol envolvente ajustado ao pescoço e clavícula
    add_loft(
        [
            oval_ring(0, -0.01, 0.34, 0.17, 0.135, 10),
            oval_ring(0, 0.00, 0.41, 0.145, 0.125, 10),
            oval_ring(0, 0.01, 0.47, 0.115, 0.105, 10),
        ],
        "hero-2",
    )


def build_cape(_add_box, _add_sphere, _add_cone, add_loft):
    # Longa faixa/capa esvoaçante estilizada da Direção D
    secs = [
        [(-0.10, 0.09, 0.44), (0.10, 0.09, 0.44), (0.09, 0.14, 0.40), (-0.09, 0.14, 0.40)],
        [(-0.15, 0.22, 0.38), (0.15, 0.22, 0.38), (0.14, 0.27, 0.34), (-0.14, 0.27, 0.34)],
        [(-0.19, 0.42, 0.26), (0.19, 0.42, 0.26), (0.18, 0.46, 0.22), (-0.18, 0.46, 0.22)],
        [(-0.17, 0.62, 0.08), (0.17, 0.62, 0.08), (0.16, 0.66, 0.04), (-0.16, 0.66, 0.04)],
        [(-0.10, 0.78, -0.14), (0.10, 0.78, -0.14), (0.09, 0.81, -0.17), (-0.09, 0.81, -0.17)],
        [(-0.02, 0.88, -0.28), (0.02, 0.88, -0.28), (0.015, 0.90, -0.30), (-0.015, 0.90, -0.30)],
    ]
    add_loft(secs, "hero-2")


def build_head(_add_box, _add_sphere, add_cone, add_loft):
    add_cone((0, 0, 0.47), 0.060, 0.054, 0.14, "hero-4", segs=8)
    # Cabeça anime contínua do queixo à coroa sem emenda na bochecha
    add_loft(
        [
            oval_ring(0, -0.045, 0.515, 0.045, 0.042, 10),
            oval_ring(0, -0.030, 0.575, 0.112, 0.110, 10),
            oval_ring(0, -0.012, 0.655, 0.140, 0.136, 10),
            oval_ring(0, -0.005, 0.735, 0.138, 0.138, 10),
            oval_ring(0, 0.005, 0.795, 0.105, 0.108, 10),
            oval_ring(0, 0.010, 0.822, 0.045, 0.045, 10),
        ],
        "hero-4",
    )


def build_hair(_add_box, add_sphere, add_cone, add_loft):
    # Calota principal de cabelo ajustada ao crânio
    add_sphere((0, 0.028, 0.708), (0.305, 0.315, 0.295), "hero-3", segs=10, rings=6)
    # Mechas da franja e laterais emoldurando sem cobrir os olhos
    for sx, ox, oz, tilt in ((-1, -0.052, 0.745, -0.20), (1, 0.052, 0.745, 0.20)):
        add_loft(
            [
                [(ox - 0.052, -0.108, oz + 0.075), (ox + 0.052, -0.108, oz + 0.075), (ox + 0.048, -0.068, oz + 0.075), (ox - 0.048, -0.068, oz + 0.075)],
                [(ox - 0.036 + tilt * 0.06, -0.144, oz), (ox + 0.036 + tilt * 0.06, -0.144, oz), (ox + 0.028, -0.112, oz), (ox - 0.028, -0.112, oz)],
                [(ox + tilt * 0.15 - 0.010, -0.138, oz - 0.070), (ox + tilt * 0.15 + 0.010, -0.138, oz - 0.070), (ox + tilt * 0.15 + 0.008, -0.118, oz - 0.070), (ox + tilt * 0.15 - 0.008, -0.118, oz - 0.070)],
            ],
            "hero-3",
        )
        side_x = sx * 0.144
        add_loft(
            [
                [(side_x - 0.022, -0.06, 0.75), (side_x + 0.022, -0.06, 0.75), (side_x + 0.022, 0.00, 0.75), (side_x - 0.022, 0.00, 0.75)],
                [(side_x - 0.018, -0.085, 0.64), (side_x + 0.018, -0.085, 0.64), (side_x + 0.018, -0.035, 0.64), (side_x - 0.018, -0.035, 0.64)],
                [(side_x - 0.008, -0.07, 0.52), (side_x + 0.008, -0.07, 0.52), (side_x + 0.008, -0.04, 0.52), (side_x - 0.008, -0.04, 0.52)],
            ],
            "hero-3",
        )
    add_cone((0, 0.155, 0.755), 0.052, 0.052, 0.045, "hero-1", segs=8, rot=(0.95, 0, 0))


def build_eyes(add_box, _add_sphere, _add_cone, _add_loft):
    for sx in (-0.052, 0.052):
        add_box((sx, -0.138, 0.645), (0.036, 0.010, 0.048), "hero-3", rot=(0, 0, -sx * 2.0))
        add_box((sx + (-0.007 if sx < 0 else 0.007), -0.142, 0.656), (0.012, 0.008, 0.015), "hero-5")


def build_ponytail(_add_box, _add_sphere, _add_cone, add_loft):
    secs = [
        oval_ring(0, 0.17, 0.76, 0.042, 0.042, 6, rot_x=0.4),
        oval_ring(0, 0.27, 0.87, 0.085, 0.065, 6, rot_x=0.3),
        oval_ring(0, 0.40, 0.81, 0.105, 0.072, 6, rot_x=-0.3),
        oval_ring(0, 0.51, 0.61, 0.080, 0.055, 6, rot_x=-0.5),
        oval_ring(0, 0.58, 0.42, 0.025, 0.020, 6, rot_x=-0.6),
    ]
    add_loft(secs, "hero-3")


def make_arm(side: str):
    s = -1 if side == "l" else 1

    def build_arm(add_box, add_sphere, _add_cone, add_loft):
        # Ombreira estilizada encaixada no ombro
        add_sphere((s * 0.25, 0.0, 0.345), (0.14, 0.14, 0.10), "hero-5", segs=8, rings=4, rot=(0, -s * 0.25, 0))
        add_box((s * 0.265, 0.0, 0.320), (0.115, 0.125, 0.032), "hero-1", rot=(0, -s * 0.25, 0))
        # Braço contínuo (ombro -> cotovelo -> punho)
        add_loft(
            [
                oval_ring(s * 0.25, 0.00, 0.33, 0.055, 0.055, 8),
                oval_ring(s * 0.32, 0.02, 0.17, 0.046, 0.046, 8),
            ],
            "hero-4",
        )
        # Braçadeira azul + punho dourado
        add_loft(
            [
                oval_ring(s * 0.32, 0.02, 0.17, 0.054, 0.054, 8),
                oval_ring(s * 0.34, -0.09, 0.02, 0.044, 0.044, 8),
            ],
            "hero-0",
        )
        add_loft(
            [
                oval_ring(s * 0.324, 0.00, 0.14, 0.058, 0.058, 8),
                oval_ring(s * 0.328, -0.02, 0.11, 0.056, 0.056, 8),
            ],
            "hero-1",
        )
        # Mão
        add_sphere((s * 0.345, -0.115, -0.01), (0.082, 0.088, 0.085), "hero-4", segs=6, rings=4)

    return build_arm


def make_blade(side: str):
    s = -1 if side == "l" else 1

    def build_blade(add_box, _add_sphere, add_cone, add_loft):
        hx, hy, hz = s * 0.345, -0.115, -0.01
        add_cone((hx, hy - 0.015, hz), 0.020, 0.020, 0.19, "hero-3", segs=6, rot=(1.38, 0, s * 0.12))
        add_box((hx + s * 0.008, hy - 0.10, hz - 0.015), (0.075, 0.04, 0.12), "hero-1", rot=(-0.18, 0, s * 0.12))
        add_box((hx + s * 0.016, hy - 0.18, hz - 0.03), (0.026, 0.10, 0.05), "hero-6", rot=(-0.15, 0, s * 0.12))
        secs = [
            [(hx + s * 0.004, hy - 0.12, hz - 0.06), (hx + s * 0.028, hy - 0.12, hz - 0.06), (hx + s * 0.028, hy - 0.12, hz + 0.025), (hx + s * 0.004, hy - 0.12, hz + 0.025)],
            [(hx + s * 0.018, hy - 0.40, hz - 0.09), (hx + s * 0.038, hy - 0.40, hz - 0.09), (hx + s * 0.038, hy - 0.40, hz - 0.005), (hx + s * 0.018, hy - 0.40, hz - 0.005)],
            [(hx + s * 0.036, hy - 0.66, hz - 0.06), (hx + s * 0.050, hy - 0.66, hz - 0.06), (hx + s * 0.050, hy - 0.66, hz + 0.015), (hx + s * 0.036, hy - 0.66, hz + 0.015)],
            [(hx + s * 0.058, hy - 0.88, hz + 0.015), (hx + s * 0.065, hy - 0.88, hz + 0.015), (hx + s * 0.065, hy - 0.88, hz + 0.032), (hx + s * 0.058, hy - 0.88, hz + 0.032)],
        ]
        add_loft(secs, "hero-5")
        add_box((hx + s * 0.028, hy - 0.32, hz - 0.07), (0.034, 0.32, 0.026), "hero-1", rot=(0.08, 0, -s * 0.04))

    return build_blade


def make_leg(side: str):
    s = -1 if side == "l" else 1

    def build_leg(add_box, _add_sphere, add_cone, add_loft):
        # Coxa + joelho + bota estilizada até exatamente z = -0.90
        add_loft(
            [
                oval_ring(s * 0.135, 0, -0.43, 0.066, 0.066, 8),
                oval_ring(s * 0.145, 0, -0.18, 0.082, 0.078, 8),
            ],
            "hero-3",
        )
        add_cone((s * 0.135, 0, -0.48), 0.064, 0.068, 0.11, "hero-4", segs=8)
        add_cone((s * 0.135, 0, -0.55), 0.072, 0.078, 0.065, "hero-5", segs=8)
        add_box((s * 0.135, -0.065, -0.55), (0.065, 0.032, 0.055), "hero-1")
        add_cone((s * 0.135, 0, -0.69), 0.062, 0.074, 0.24, "hero-3", segs=8)
        add_box((s * 0.135, -0.042, -0.85), (0.13, 0.24, 0.10), "hero-3", taper_top=(0.82, 0.85))
        add_box((s * 0.135, -0.145, -0.87), (0.095, 0.042, 0.05), "hero-1")

    return build_leg


PARTS = [
    ("torso", (0.0, 0.0, 0.05), build_torso, True),
    ("belt", (0.0, 0.0, -0.18), build_belt, False),
    ("emblem", (0.0, 0.0, 0.18), build_emblem, False),
    ("collar", (0.0, 0.0, 0.46), build_collar, True),
    ("cape", (0.0, 0.14, 0.44), build_cape, True),
    ("head", (0.0, 0.0, 0.56), build_head, True),
    ("hair", (0.0, 0.0, 0.68), build_hair, True),
    ("eyes", (0.0, -0.22, 0.64), build_eyes, False),
    ("ponytail", (0.0, 0.20, 0.76), build_ponytail, True),
    ("arm_l", (-0.28, 0.0, 0.34), make_arm("l"), True),
    ("arm_r", (0.28, 0.0, 0.34), make_arm("r"), True),
    ("blade_l", (-0.28, 0.0, 0.34), make_blade("l"), False),
    ("blade_r", (0.28, 0.0, 0.34), make_blade("r"), False),
    ("leg_l", (-0.14, 0.0, -0.18), make_leg("l"), True),
    ("leg_r", (0.14, 0.0, -0.18), make_leg("r"), True),
]


def inspect_glb(glb_path: str) -> None:
    with open(glb_path, "rb") as f:
        data = f.read()
    magic, version, total_len = struct.unpack_from("<III", data, 0)
    assert magic == 0x46546C67 and version == 2, f"GLB header inválido: {magic:#x} v{version}"
    json_len, json_type = struct.unpack_from("<II", data, 12)
    assert json_type == 0x4E4F534A
    gltf = json.loads(data[20 : 20 + json_len].decode("utf-8"))
    print("GLB_BYTES:", len(data), "TOTAL_LEN:", total_len)
    print("GLB_EXTENSIONS:", gltf.get("extensionsUsed"))
    print("GLB_ANIMATIONS:", gltf.get("animations"))
    print("GLB_CAMERAS:", gltf.get("cameras"))
    print("GLB_NODES:", [n.get("name") for n in gltf.get("nodes", [])])
    print("GLB_MATERIALS:", [m.get("name") for m in gltf.get("materials", [])])
    assert not gltf.get("extensionsUsed"), f"Extensões inesperadas: {gltf.get('extensionsUsed')}"
    assert not gltf.get("animations"), "Animações não esperadas no GLB estático"
    assert not gltf.get("cameras"), "Câmeras não esperadas no GLB"


def render_preview(preview_path: str) -> None:
    scene = bpy.context.scene
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = Vector((1.9, -2.5, 0.55))
    direction = Vector((0.0, 0.0, 0.04)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "MATERIAL"
    scene.render.resolution_x = 640
    scene.render.resolution_y = 640
    scene.render.filepath = preview_path
    bpy.ops.render.render(write_still=True)

    bpy.data.objects.remove(cam_obj, do_unlink=True)
    bpy.data.cameras.remove(cam_data, do_unlink=True)


def main() -> None:
    clear_scene()
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    mats = create_materials()
    objs = []
    for name, pivot, fn, smooth in PARTS:
        objs.append(make_part(name, pivot, mats, fn, smooth=smooth))

    bpy.context.view_layer.update()
    total_tris = 0
    min_z = 999.0
    max_z = -999.0
    for obj in objs:
        tris = len(obj.data.polygons)
        total_tris += tris
        zs = [(obj.matrix_world @ v.co).z for v in obj.data.vertices]
        min_z = min(min_z, min(zs))
        max_z = max(max_z, max(zs))
        print(f"PART {obj.name}: tris={tris}, mats={[m.name for m in obj.data.materials]}, z=[{min(zs):.3f}, {max(zs):.3f}]")

    print(f"SUMMARY: parts={len(PARTS)}, tris={total_tris}, z=[{min_z:.3f}, {max_z:.3f}]")

    os.makedirs(os.path.dirname(BLEND_PATH), exist_ok=True)
    os.makedirs(os.path.dirname(GLB_PATH), exist_ok=True)

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    bpy.ops.export_scene.gltf(
        filepath=GLB_PATH,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_texcoords=False,
        export_normals=True,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_skins=False,
        export_morph=False,
    )
    inspect_glb(GLB_PATH)

    if "--preview" in sys.argv:
        idx = sys.argv.index("--preview")
        if idx + 1 < len(sys.argv):
            render_preview(sys.argv[idx + 1])


if __name__ == "__main__":
    main()

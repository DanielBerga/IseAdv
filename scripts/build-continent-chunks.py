"""Fatia o Continente dos Ecos em chunks binarios de heightfield + manifesto LOD para runtime WebGL."""

from __future__ import annotations

import importlib.util
import json
import os
import numpy as np

ROOT_DIR = (
    os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    if "__file__" in globals()
    else r"C:\Users\vaniv\DAN\IseAdv"
)
BASE_SCRIPT = os.path.join(ROOT_DIR, "scripts", "build-continent-base.py")
CHUNKS_DIR = os.path.join(ROOT_DIR, "apps", "client", "public", "assets", "continent", "chunks")

CHUNK_SIZE = 2000.0
GRID_VERTS = 129
MIN_Y = -120.0
MAX_Y = 600.0
SCALE_XZ = 100.0
SCALE_Y = 35.0
CX_RANGE = range(-6, 7)  # X in [-12000, +14000]
CZ_RANGE = range(-4, 4)  # Z in [-8000, +8000]

LOD_CONFIG = [
    {"level": 0, "stride": 1, "maxDistance": 2600},
    {"level": 1, "stride": 2, "maxDistance": 6200},
    {"level": 2, "stride": 4, "maxDistance": 13500},
    {"level": 3, "stride": 8, "maxDistance": 40000},
]


def load_base_module():
    spec = importlib.util.spec_from_file_location("build_continent_base", BASE_SCRIPT)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Nao foi possivel carregar {BASE_SCRIPT}")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def main() -> None:
    base = load_base_module()
    field, fx0, fy0, fine_step = base.extract_land_field()
    sea_world = float(base.SEA_LEVEL) * SCALE_Y

    os.makedirs(CHUNKS_DIR, exist_ok=True)
    for entry in os.listdir(CHUNKS_DIR):
        if entry.startswith("c_") and entry.endswith(".bin"):
            os.remove(os.path.join(CHUNKS_DIR, entry))

    rel_coords = np.linspace(0.0, CHUNK_SIZE, GRID_VERTS, dtype=np.float64)
    grid_x, grid_z = np.meshgrid(rel_coords, rel_coords)

    chunks_meta: list[dict[str, object]] = []
    total_bytes = 0

    for cz in CZ_RANGE:
        for cx in CX_RANGE:
            wx = cx * CHUNK_SIZE + grid_x
            wz = cz * CHUNK_SIZE + grid_z
            bx = wx / SCALE_XZ
            by = wz / SCALE_XZ

            f_grid = base.sample_field_np(field, fx0, fy0, fine_step, bx, by)
            h_raw = base.compute_heights_np(bx, by, f_grid)

            # Rebaixa vertices oceanicos abaixo do fundo do mar para falésias fechadas sob o plano da agua.
            ocean_blend = base.sstep(0.42, 0.47, f_grid)
            h_chunk = -2.75 * (1.0 - ocean_blend) + h_raw * ocean_blend
            y_world = h_chunk * SCALE_Y

            c_min = float(y_world.min())
            c_max = float(y_world.max())
            if c_max <= sea_world - 0.5:
                continue

            quantized = np.clip(
                np.round((y_world - MIN_Y) / (MAX_Y - MIN_Y) * 65535.0),
                0,
                65535,
            ).astype("<u2")

            filename = f"c_{cx}_{cz}.bin"
            out_path = os.path.join(CHUNKS_DIR, filename)
            with open(out_path, "wb") as fh:
                fh.write(quantized.tobytes(order="C"))
            total_bytes += os.path.getsize(out_path)

            chunks_meta.append(
                {
                    "cx": cx,
                    "cz": cz,
                    "file": filename,
                    "minY": round(c_min, 2),
                    "maxY": round(c_max, 2),
                }
            )

    chunks_meta.sort(
        key=lambda c: ((float(c["cx"]) + 0.5) * CHUNK_SIZE) ** 2 + ((float(c["cz"]) + 0.5) * CHUNK_SIZE) ** 2
    )

    manifest = {
        "version": 1,
        "chunkSize": CHUNK_SIZE,
        "gridVerts": GRID_VERTS,
        "minY": MIN_Y,
        "maxY": MAX_Y,
        "seaLevel": sea_world,
        "lods": LOD_CONFIG,
        "chunks": chunks_meta,
    }
    manifest_path = os.path.join(CHUNKS_DIR, "manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2)
        fh.write("\n")

    # Conferir cotas de referencia em pontos-chave do continente
    sample_pts = [
        ("Convergenia", 0.0, 0.0),
        ("Planalto", 4400.0, 1600.0),
        ("Mata", -3200.0, 3150.0),
        ("Bastilha", 5200.0, -2050.0),
        ("Salina", -6000.0, -1800.0),
    ]
    samples_report = []
    for label, sx, sz in sample_pts:
        bx_s = np.array([[sx / SCALE_XZ]], dtype=np.float64)
        by_s = np.array([[sz / SCALE_XZ]], dtype=np.float64)
        f_s = base.sample_field_np(field, fx0, fy0, fine_step, bx_s, by_s)
        h_s = base.compute_heights_np(bx_s, by_s, f_s)
        samples_report.append(f"{label}={float(h_s[0, 0]) * SCALE_Y:.2f}m")

    print(
        f"CHUNKS_OK count={len(chunks_meta)} total_bytes={total_bytes} ({total_bytes / 1024:.1f} KB) "
        + " ".join(samples_report)
    )


if __name__ == "__main__":
    main()

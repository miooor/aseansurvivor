"""Bake an eight-pose stride from each survivor's four directional key poses.

Run from any directory with Pillow, NumPy, and opencv-python-headless. Pass
an output directory to stage the atlases for review before installing them.
"""

import argparse
from pathlib import Path

import cv2
import numpy as np
from PIL import Image


SHEETS = (
    'ustaz-motion.png', 'rempit-motion.png', 'nok-motion.png',
    'lan-motion.png', 'sari-motion.png', 'asha-motion.webp',
    'pag-pag-motion.webp', 'dani-motion.webp', 'vanna-motion.webp',
    'keo-motion.webp', 'nadi-motion.webp', 'lia-motion.webp',
)
DIRECTIONS = 8
KEY_POSES = 4
MOTION_ROWS = 8
BAKED_ROWS = 12
STRIDE_ROWS = (0, 8, 1, 9, 2, 10, 3, 11)


def anchor(cel):
    ys, xs = np.nonzero(cel[:, :, 3] >= 160)
    top, bottom = ys.min(), ys.max()
    upper = (ys >= top + (bottom - top) * .11) & (ys <= top + (bottom - top) * .32)
    return float(np.median(xs[upper])), int(bottom)


def register(cel, reference):
    x, foot = anchor(cel)
    shift_x, shift_y = round(reference[0] - x), reference[1] - foot
    ys, xs = np.nonzero(cel[:, :, 3])
    width, height = cel.shape[1], cel.shape[0]
    shift_x = np.clip(shift_x, 1 - xs.min(), width - 2 - xs.max())
    shift_y = np.clip(shift_y, 1 - ys.min(), height - 2 - ys.max())
    matrix = np.float32([[1, 0, shift_x], [0, 1, shift_y]])
    return cv2.warpAffine(cel, matrix, (width, height), flags=cv2.INTER_NEAREST)


def premultiply(cel):
    result = cel.astype(np.float32) / 255
    result[:, :, :3] *= result[:, :, 3:4]
    return result


def unpack(pixels):
    alpha = pixels[:, :, 3:4]
    pixels[:, :, :3] /= np.maximum(alpha, 1 / 255)
    result = np.rint(np.clip(pixels, 0, 1) * 255).astype(np.uint8)
    result[result[:, :, 3] < 6] = 0
    return result


def guide(pixels):
    # Include opacity in the motion estimate so the solver locks onto both
    # the painted details and the silhouette against a transparent gutter.
    light = cv2.cvtColor(pixels[:, :, :3], cv2.COLOR_RGB2GRAY)
    return np.uint8(np.clip((.68 * light + .32 * pixels[:, :, 3]) * 255, 0, 255))


def warp_to_middle(pixels, flow, grid):
    # Solve the inverse sampling position for half of the measured motion.
    source = grid - flow * .5
    for _ in range(2):
        displacement = cv2.remap(flow, source, None, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        source = grid - displacement * .5
    return cv2.remap(pixels, source, None, cv2.INTER_LINEAR)


def passing_pose(first, second, solver, grid):
    # Keep extrapolated pixels inside the pair's silhouette bounds. In
    # particular, a solver overshoot should never extend below the foot line.
    union = np.maximum(first[:, :, 3], second[:, :, 3])
    x, y, width, height = cv2.boundingRect(union)
    first, second = premultiply(first), premultiply(second)
    start, end = guide(first), guide(second)
    forward = solver.calc(start, end, None)
    backward = solver.calc(end, start, None)
    ahead = warp_to_middle(first, forward, grid)
    behind = warp_to_middle(second, backward, grid)
    midpoint = (ahead + behind) * .5
    # The grounded foot may be visible in only one of the warped poses.
    # Hold its coverage so the passing pose doesn't read as airborne.
    lower = np.clip((grid[:, :, 1:2] - (y + height * .72)) / (height * .15), 0, 1)
    alpha = midpoint[:, :, 3:4]
    coverage = np.maximum(ahead[:, :, 3:4], behind[:, :, 3:4])
    held = alpha + (coverage - alpha) * lower * .65
    midpoint[:, :, :3] *= held / np.maximum(alpha, 1 / 255)
    midpoint[:, :, 3:4] = held
    clipped = np.zeros_like(midpoint)
    bounds = slice(y, y + height), slice(x, x + width)
    clipped[bounds] = midpoint[bounds]
    return unpack(clipped)


def riding_poses(base, grid):
    # Keep the tyre contacts and muffler on the base cel. Animate the seated
    # rider's suspension and weight shift above the lower chassis.
    poses = [base]
    pixels = premultiply(base)
    y = grid[:, :, 1]
    knee = np.clip((88 - y) / 40, 0, 1)
    weight = knee * knee * (3 - 2 * knee)
    for step in range(1, len(STRIDE_ROWS)):
        phase = step * np.pi / 4
        coords = grid.copy()
        coords[:, :, 1] -= weight * (3.8 * np.sin(phase * 2) + 1.2 * (np.cos(phase) - 1))
        coords[:, :, 0] -= weight * 2.5 * np.sin(phase)
        pose = unpack(cv2.remap(pixels, coords, None, cv2.INTER_LINEAR))
        pose[88:] = base[88:]
        poses.append(pose)
    return poses


def bake(source, output, solver):
    image = Image.open(source).convert('RGBA')
    cell_width = image.width // DIRECTIONS
    cell_height = cell_width * 3 // 5
    assert image.width == cell_width * DIRECTIONS
    assert image.height in (MOTION_ROWS * cell_height, BAKED_ROWS * cell_height)
    height = BAKED_ROWS * cell_height
    atlas = Image.new('RGBA', (image.width, height))
    atlas.paste(image.crop((0, 0, image.width, MOTION_ROWS * cell_height)))
    grid = np.stack(np.meshgrid(np.arange(cell_width), np.arange(cell_height)), axis=-1).astype(np.float32)
    for direction in range(DIRECTIONS):
        x = direction * cell_width
        cels = [np.array(image.crop((x, row * cell_height, x + cell_width, (row + 1) * cell_height)))
                for row in range(KEY_POSES)]
        if source.name == 'rempit-motion.png':
            poses = riding_poses(cels[0], grid)
        else:
            reference = anchor(cels[0])
            cels = [register(cel, reference) for cel in cels]
            poses = []
            for index, cel in enumerate(cels):
                poses.extend((cel, passing_pose(cel, cels[(index + 1) % KEY_POSES], solver, grid)))
        for row, pose in zip(STRIDE_ROWS, poses, strict=True):
            atlas.paste(Image.fromarray(pose), (x, row * cell_height))
    if output.suffix == '.webp':
        atlas.save(output, quality=91, alpha_quality=100, method=6)
    else:
        atlas.save(output, optimize=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output_directory', type=Path)
    parser.add_argument('--source', type=Path, default=Path(__file__).resolve().parent)
    args = parser.parse_args()
    args.output_directory.mkdir(parents=True, exist_ok=True)
    cv2.setNumThreads(1)
    solver = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    for name in SHEETS:
        bake(args.source / name, args.output_directory / name, solver)
        print(name, flush=True)


if __name__ == '__main__':
    main()

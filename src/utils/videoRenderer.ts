import type { VideoScene, VideoStoryboard } from "../types/content";

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function render1DBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  accentHex: string,
  elapsedSec: number,
  sceneProgress: number
) {
  const yCenter = height * 0.78;
  ctx.save();

  // Horizontal 1D axis tracks
  for (let row = -2; row <= 2; row++) {
    const y = yCenter + row * 16;
    ctx.strokeStyle =
      row === 0 ? `${accentHex}AA` : `${accentHex}2A`;
    ctx.lineWidth = row === 0 ? 2.5 : 1;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 12) {
      const norm = x / width;
      const wave =
        Math.sin(norm * 14 + elapsedSec * 3.4 + row * 0.7) *
        (row === 0 ? 18 : 8) *
        Math.sin(norm * Math.PI);
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }

  // Sweeping 1D linear pulse cursor
  const pulseX = ((elapsedSec * 0.32) % 1) * width;
  const cursorGrad = ctx.createLinearGradient(pulseX - 90, 0, pulseX + 90, 0);
  cursorGrad.addColorStop(0, `${accentHex}00`);
  cursorGrad.addColorStop(0.5, `${accentHex}CC`);
  cursorGrad.addColorStop(1, `${accentHex}00`);
  ctx.strokeStyle = cursorGrad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pulseX - 90, yCenter);
  ctx.lineTo(pulseX + 90, yCenter);
  ctx.stroke();

  // Top linear tick ruler
  ctx.fillStyle = `${accentHex}55`;
  const tickCount = 24;
  for (let i = 0; i <= tickCount; i++) {
    const tx = (width * 0.1) + ((width * 0.8) * i) / tickCount;
    const isMajor = i % 4 === 0;
    const activeOffset = Math.abs(i / tickCount - sceneProgress) < 0.08 ? 6 : 0;
    ctx.fillRect(tx, height * 0.12, 1.5, (isMajor ? 14 : 7) + activeOffset);
  }
  ctx.restore();
}

function render2DBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  accentHex: string,
  elapsedSec: number,
  sceneProgress: number
) {
  ctx.save();
  const isVertical = height > width;
  const anchorX = isVertical ? width * 0.72 : width * 0.78;
  const anchorY = isVertical ? height * 0.24 : height * 0.42;
  const baseSize = Math.min(width, height) * 0.24;

  // Rotating 2D geometric rings
  ctx.strokeStyle = `${accentHex}38`;
  ctx.lineWidth = 2;
  for (let r = 1; r <= 3; r++) {
    ctx.beginPath();
    ctx.arc(
      anchorX,
      anchorY,
      baseSize * (0.55 + r * 0.34),
      elapsedSec * 0.4 * (r % 2 === 0 ? 1 : -1),
      elapsedSec * 0.4 * (r % 2 === 0 ? 1 : -1) + Math.PI * 1.45
    );
    ctx.stroke();
  }

  // Layered rotating 2D squares
  for (let i = 0; i < 2; i++) {
    ctx.save();
    ctx.translate(anchorX, anchorY);
    ctx.rotate(elapsedSec * (i === 0 ? 0.28 : -0.18) + sceneProgress * 0.4);
    const s = baseSize * (1.1 - i * 0.35);
    ctx.strokeStyle = i === 0 ? `${accentHex}55` : `${accentHex}88`;
    ctx.lineWidth = 2;
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.restore();
  }
  ctx.restore();
}

function render3DBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  accentHex: string,
  elapsedSec: number
) {
  ctx.save();

  // 1) Perspective 3D horizon grid
  const horizonY = height * 0.62;
  const vanishX = width * 0.5;
  ctx.strokeStyle = `${accentHex}2C`;
  ctx.lineWidth = 1.25;

  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(vanishX + i * 28, horizonY);
    ctx.lineTo(vanishX + i * 195, height);
    ctx.stroke();
  }

  for (let z = 1; z <= 8; z++) {
    const t = ((z / 8 + (elapsedSec * 0.22) % (1 / 8)) % 1);
    const y = horizonY + Math.pow(t, 1.8) * (height - horizonY);
    ctx.globalAlpha = 0.15 + t * 0.35;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 2) True perspective-projected rotating 3D cube + inner octahedron
  const isVertical = height > width;
  const centerX = isVertical ? width * 0.5 : width * 0.77;
  const centerY = isVertical ? height * 0.25 : height * 0.46;
  const scale = Math.min(width, height) * 0.18;

  const cubeVerts: [number, number, number][] = [
    [-1, -1, -1],
    [1, -1, -1],
    [1, 1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1],
  ];
  const cubeEdges: [number, number][] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const cubeFaces: [number, number, number, number][] = [
    [0, 1, 2, 3],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [2, 3, 7, 6],
    [0, 3, 7, 4],
    [1, 2, 6, 5],
  ];

  const ax = elapsedSec * 0.55;
  const ay = elapsedSec * 0.8;
  const cosX = Math.cos(ax);
  const sinX = Math.sin(ax);
  const cosY = Math.cos(ay);
  const sinY = Math.sin(ay);

  const projected = cubeVerts.map(([vx, vy, vz]) => {
    // Rotate Y
    const x1 = vx * cosY - vz * sinY;
    const z1 = vx * sinY + vz * cosY;
    // Rotate X
    const y2 = vy * cosX - z1 * sinX;
    const z2 = vy * sinX + z1 * cosX;

    const dist = 4.2;
    const p = dist / (dist + z2);
    return {
      x: centerX + x1 * scale * p,
      y: centerY + y2 * scale * p,
      z: z2,
    };
  });

  // Painter's sort faces
  const sortedFaces = cubeFaces
    .map((face) => ({
      face,
      avgZ: face.reduce((acc, idx) => acc + projected[idx].z, 0) / 4,
    }))
    .sort((a, b) => b.avgZ - a.avgZ);

  for (const { face, avgZ } of sortedFaces) {
    const shadeAlpha = Math.max(0.05, Math.min(0.24, 0.16 - avgZ * 0.06));
    ctx.fillStyle = `${accentHex}${Math.round(shadeAlpha * 255)
      .toString(16)
      .padStart(2, "0")}`;
    ctx.beginPath();
    face.forEach((idx, i) => {
      if (i === 0) ctx.moveTo(projected[idx].x, projected[idx].y);
      else ctx.lineTo(projected[idx].x, projected[idx].y);
    });
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = `${accentHex}CC`;
  ctx.lineWidth = 2;
  for (const [a, b] of cubeEdges) {
    ctx.beginPath();
    ctx.moveTo(projected[a].x, projected[a].y);
    ctx.lineTo(projected[b].x, projected[b].y);
    ctx.stroke();
  }

  ctx.restore();
}

// 16 vertices & 32 edges of a 4D Hypercube (Tesseract)
const TESSERACT_VERTS: [number, number, number, number][] = Array.from(
  { length: 16 },
  (_, i) => [
    i & 1 ? 1 : -1,
    i & 2 ? 1 : -1,
    i & 4 ? 1 : -1,
    i & 8 ? 1 : -1,
  ]
);

const TESSERACT_EDGES: [number, number][] = [];
for (let i = 0; i < 16; i++) {
  for (let bit = 0; bit < 4; bit++) {
    const j = i ^ (1 << bit);
    if (i < j) TESSERACT_EDGES.push([i, j]);
  }
}

function render4DBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  accentHex: string,
  elapsedSec: number
) {
  ctx.save();
  const isVertical = height > width;
  const centerX = isVertical ? width * 0.5 : width * 0.77;
  const centerY = isVertical ? height * 0.25 : height * 0.48;
  const scale = Math.min(width, height) * 0.21;

  // Render 3 temporal-echo ghost trails along the 4th dimension (time)
  const echoOffsets = [-0.28, -0.14, 0];
  echoOffsets.forEach((timeOffset, layerIdx) => {
    const t = Math.max(0, elapsedSec + timeOffset);
    const angleXW = t * 0.75;
    const angleYW = t * 0.52;
    const angleXY = t * 0.35;
    const isPrimary = layerIdx === echoOffsets.length - 1;

    const cXW = Math.cos(angleXW);
    const sXW = Math.sin(angleXW);
    const cYW = Math.cos(angleYW);
    const sYW = Math.sin(angleYW);
    const cXY = Math.cos(angleXY);
    const sXY = Math.sin(angleXY);

    const projected = TESSERACT_VERTS.map(([vx, vy, vz, vw]) => {
      // Rotate XW plane (4th dimension rotation)
      const x1 = vx * cXW - vw * sXW;
      const w1 = vx * sXW + vw * cXW;
      // Rotate YW plane
      const y2 = vy * cYW - w1 * sYW;
      const w2 = vy * sYW + w1 * cYW;
      // Rotate XY plane
      const x3 = x1 * cXY - y2 * sXY;
      const y3 = x1 * sXY + y2 * cXY;

      // Project 4D -> 3D
      const wDist = 2.8;
      const p4 = wDist / (wDist - w2);
      const x3d = x3 * p4;
      const y3d = y3 * p4;
      const z3d = vz * p4;

      // Project 3D -> 2D
      const zDist = 4.2;
      const p3 = zDist / (zDist - z3d * 0.55);

      return {
        x: centerX + x3d * scale * p3,
        y: centerY + y3d * scale * p3,
        w: w2,
      };
    });

    ctx.strokeStyle = isPrimary
      ? `${accentHex}D9`
      : `${accentHex}${layerIdx === 0 ? "22" : "44"}`;
    ctx.lineWidth = isPrimary ? 2 : 1.25;

    for (const [a, b] of TESSERACT_EDGES) {
      ctx.beginPath();
      ctx.moveTo(projected[a].x, projected[a].y);
      ctx.lineTo(projected[b].x, projected[b].y);
      ctx.stroke();
    }

    if (isPrimary) {
      for (const pt of projected) {
        const radius = Math.max(2, 3.2 + pt.w * 1.1);
        ctx.fillStyle = pt.w > 0 ? "#FFFFFF" : accentHex;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  ctx.restore();
}

export function drawStoryboardFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  storyboard: VideoStoryboard,
  elapsedSec: number,
  totalSec: number
) {
  const scenes = storyboard.scenes;
  let accum = 0;
  let sceneIndex = 0;
  let sceneElapsed = 0;

  for (let i = 0; i < scenes.length; i++) {
    const dur = scenes[i].durationSec;
    if (elapsedSec <= accum + dur || i === scenes.length - 1) {
      sceneIndex = i;
      sceneElapsed = Math.max(0, elapsedSec - accum);
      break;
    }
    accum += dur;
  }

  const scene: VideoScene = scenes[sceneIndex];
  const sceneProgress = Math.min(1, sceneElapsed / Math.max(0.1, scene.durationSec));
  const ease = sceneProgress < 0.2 ? sceneProgress / 0.2 : 1;
  const smoothFadeIn = ease * ease * (3 - 2 * ease);

  // Base background
  ctx.fillStyle = scene.bgHex || "#171329";
  ctx.fillRect(0, 0, width, height);

  // Ambient radial depth glow
  const cxOffset =
    scene.motion === "pan"
      ? (sceneProgress - 0.5) * width * 0.24
      : Math.sin(sceneProgress * Math.PI) * width * 0.06;
  const cyOffset =
    scene.motion === "slide"
      ? (0.5 - sceneProgress) * height * 0.14
      : Math.cos(sceneProgress * Math.PI) * height * 0.05;
  const radiusScale = scene.motion === "zoom" ? 0.45 + sceneProgress * 0.2 : 0.5;

  const grad = ctx.createRadialGradient(
    width * 0.72 + cxOffset,
    height * 0.32 + cyOffset,
    10,
    width * 0.72 + cxOffset,
    height * 0.32 + cyOffset,
    Math.max(width, height) * radiusScale
  );
  grad.addColorStop(0, `${scene.accentHex}3D`);
  grad.addColorStop(1, `${scene.bgHex}00`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Dimension-specific backdrop geometry (1D / 2D / 3D / 4D)
  const dimension = storyboard.dimension || "2D";
  if (dimension === "1D") {
    render1DBackdrop(ctx, width, height, scene.accentHex, elapsedSec, sceneProgress);
  } else if (dimension === "3D") {
    render3DBackdrop(ctx, width, height, scene.accentHex, elapsedSec);
  } else if (dimension === "4D") {
    render4DBackdrop(ctx, width, height, scene.accentHex, elapsedSec);
  } else {
    render2DBackdrop(ctx, width, height, scene.accentHex, elapsedSec, sceneProgress);
  }

  // Subtle geometric framing border
  ctx.save();
  ctx.strokeStyle = `${scene.accentHex}33`;
  ctx.lineWidth = 2;
  const inset = Math.round(Math.min(width, height) * 0.055);
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  ctx.restore();

  const isVertical = storyboard.aspectRatio === "9:16";
  const padX = width * 0.095;
  const maxTextWidth = isVertical ? width - padX * 2 : width * 0.54;

  // Top scene & dimension label
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = scene.accentHex;
  ctx.font = `600 ${isVertical ? 22 : 19}px "JetBrains Mono", monospace`;
  ctx.fillText(
    `${dimension} · SCENE ${String(sceneIndex + 1).padStart(2, "0")} / ${String(scenes.length).padStart(2, "0")}`,
    padX,
    inset + (isVertical ? 54 : 46)
  );
  ctx.restore();

  // Kinetic motion offset for text block
  const motionY =
    scene.motion === "slide"
      ? (1 - smoothFadeIn) * 32
      : scene.motion === "fade"
        ? (1 - smoothFadeIn) * 14
        : 0;
  const textScale = scene.motion === "zoom" ? 0.97 + sceneProgress * 0.04 : 1;

  ctx.save();
  ctx.globalAlpha = smoothFadeIn;
  ctx.translate(width / 2, height / 2 + motionY);
  ctx.scale(textScale, textScale);
  ctx.translate(-width / 2, -height / 2);

  const headlineSize = isVertical ? 50 : 54;
  ctx.font = `700 ${headlineSize}px "Plus Jakarta Sans", sans-serif`;
  const headlineLines = wrapLines(ctx, scene.headline, maxTextWidth);
  const headlineLineH = headlineSize * 1.18;

  const captionSize = isVertical ? 28 : 26;
  ctx.font = `400 ${captionSize}px "DM Sans", sans-serif`;
  const captionLines = wrapLines(ctx, scene.caption, maxTextWidth);
  const captionLineH = captionSize * 1.45;

  const blockHeight =
    headlineLines.length * headlineLineH +
    24 +
    captionLines.length * captionLineH;
  const verticalOffset = isVertical ? height * 0.08 : 0;
  let cursorY = (height - blockHeight) / 2 + headlineSize * 0.8 + verticalOffset;

  ctx.font = `700 ${headlineSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = "#FFFFFF";
  for (const line of headlineLines) {
    ctx.fillText(line, padX, cursorY);
    cursorY += headlineLineH;
  }

  cursorY += 16;

  ctx.fillStyle = scene.accentHex;
  ctx.fillRect(padX, cursorY - 12, 64, 4);

  cursorY += 26;

  ctx.font = `400 ${captionSize}px "DM Sans", sans-serif`;
  ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
  for (const line of captionLines) {
    ctx.fillText(line, padX, cursorY);
    cursorY += captionLineH;
  }
  ctx.restore();

  // Bottom progress bar
  const overallProgress = Math.min(1, elapsedSec / Math.max(0.1, totalSec));
  const barY = height - inset - 18;
  const barW = width - padX * 2;
  ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
  ctx.fillRect(padX, barY, barW, 5);
  ctx.fillStyle = scene.accentHex;
  ctx.fillRect(padX, barY, barW * overallProgress, 5);
}

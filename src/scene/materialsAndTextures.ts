import * as THREE from 'three';

export interface CampusMaterialLibrary {
  meadowMat: THREE.MeshStandardMaterial;
  campusBaseMat: THREE.MeshStandardMaterial;
  asphaltMat: THREE.MeshStandardMaterial;
  sidewalkMat: THREE.MeshStandardMaterial;
  concreteMat: THREE.MeshStandardMaterial;
  creamWallMat: THREE.MeshStandardMaterial;
  warmWallMat: THREE.MeshStandardMaterial;
  softYellowWallMat: THREE.MeshStandardMaterial;
  mintWallMat: THREE.MeshStandardMaterial;
  slateRoofMat: THREE.MeshStandardMaterial;
  brownRoofMat: THREE.MeshStandardMaterial;
  tealRoofMat: THREE.MeshStandardMaterial;
  redRoofMat: THREE.MeshStandardMaterial;
  whiteCanopyMat: THREE.MeshStandardMaterial;
  steelMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  windowDayNightMat: THREE.MeshStandardMaterial;
  warmInteriorMat: THREE.MeshStandardMaterial;
  lanternBulbMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  signBoardMat: THREE.MeshStandardMaterial;
  gateArchSignMat: THREE.MeshStandardMaterial;
  building5SignMat: THREE.MeshStandardMaterial;
  basketballCourtMat: THREE.MeshStandardMaterial;
  footballPitchMat: THREE.MeshStandardMaterial;
  thaiFlagMat: THREE.MeshStandardMaterial;
  disposables: Array<{ dispose: () => void }>;
}

function makeCanvasTexture(
  width: number,
  height: number,
  maxAnisotropy: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createCampusMaterials(maxAnisotropy: number): CampusMaterialLibrary {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // School Monument Sign Texture
  const schoolSignTex = track(
    makeCanvasTexture(1024, 320, maxAnisotropy, (ctx, w, h) => {
      ctx.fillStyle = '#0f2a4a';
      ctx.fillRect(0, 0, w, h);

      // Gold border trim
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 14;
      ctx.strokeRect(14, 14, w - 28, h - 28);

      // Emblem circle on left
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(125, h / 2, 66, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f2a4a';
      ctx.beginPath();
      ctx.arc(125, h / 2, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.font = 'bold 54px "Prompt", "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('ด.ป.', 125, h / 2 + 2);

      // Thai School Name
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 48px "Prompt", "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('วิทยาลัยเทคโนโลยีดรุณาโปลีเทคนิค', 220, h / 2 - 26);

      ctx.fillStyle = '#fde68a';
      ctx.font = '600 26px "Prompt", "Noto Sans Thai", sans-serif';
      ctx.fillText('DARUNA POLYTECHNIC TECHNOLOGICAL COLLEGE', 222, h / 2 + 34);
    }),
  );

  // Gate Arch Banner Texture
  const gateArchTex = track(
    makeCanvasTexture(1024, 192, maxAnisotropy, (ctx, w, h) => {
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(0, 0, w, 14);
      ctx.fillRect(0, h - 14, w, 14);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 50px "Prompt", "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('วิทยาลัยเทคโนโลยีดรุณาโปลีเทคนิค', w / 2, h / 2 - 12);
      ctx.fillStyle = '#bfdbfe';
      ctx.font = '600 24px "Prompt", "Noto Sans Thai", sans-serif';
      ctx.fillText('ยินดีต้อนรับ · ยวงบอสโก', w / 2, h / 2 + 40);
    }),
  );

  // 5-story Building Plaque Texture
  const building5Tex = track(
    makeCanvasTexture(1024, 192, maxAnisotropy, (ctx, w, h) => {
      ctx.fillStyle = '#164e63';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 54px "Prompt", "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('อาคารเรียนหลัก 5 ชั้น · ยวงบอสโก', w / 2, h / 2);
    }),
  );

  // Basketball Court Texture
  const basketballTex = track(
    makeCanvasTexture(1024, 1280, maxAnisotropy, (ctx, w, h) => {
      // Red outer apron
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 0, w, h);

      // Orange playing court
      const padX = 88;
      const padY = 92;
      const cw = w - padX * 2;
      const ch = h - padY * 2;
      ctx.fillStyle = '#f97316';
      ctx.fillRect(padX, padY, cw, ch);

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 10;
      ctx.strokeRect(padX, padY, cw, ch);

      // Half court line & center circle
      ctx.beginPath();
      ctx.moveTo(padX, h / 2);
      ctx.lineTo(padX + cw, h / 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 105, 0, Math.PI * 2);
      ctx.stroke();

      // Top & Bottom Keys + 3-point arcs
      const drawEnd = (isTop: boolean) => {
        const yEdge = isTop ? padY : padY + ch;
        const dir = isTop ? 1 : -1;

        ctx.fillStyle = '#ea580c';
        ctx.fillRect(w / 2 - 90, isTop ? yEdge : yEdge - 210, 180, 210);
        ctx.strokeRect(w / 2 - 90, isTop ? yEdge : yEdge - 210, 180, 210);

        // Free throw circle
        ctx.beginPath();
        ctx.arc(w / 2, yEdge + dir * 210, 90, 0, Math.PI * 2);
        ctx.stroke();

        // 3-point arc
        ctx.beginPath();
        ctx.arc(
          w / 2,
          yEdge + dir * 65,
          285,
          isTop ? 0.15 : Math.PI + 0.15,
          isTop ? Math.PI - 0.15 : Math.PI * 2 - 0.15,
        );
        ctx.stroke();
      };

      drawEnd(true);
      drawEnd(false);
    }),
  );

  // Football Pitch Texture
  const footballTex = track(
    makeCanvasTexture(1280, 820, maxAnisotropy, (ctx, w, h) => {
      const stripes = 12;
      const sw = w / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#22c55e' : '#16a34a';
        ctx.fillRect(i * sw, 0, sw + 1, h);
      }

      const pad = 54;
      const pw = w - pad * 2;
      const ph = h - pad * 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 8;
      ctx.strokeRect(pad, pad, pw, ph);

      // Halfway line
      ctx.beginPath();
      ctx.moveTo(w / 2, pad);
      ctx.lineTo(w / 2, pad + ph);
      ctx.stroke();

      // Center circle & spot
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 105, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 10, 0, Math.PI * 2);
      ctx.fill();

      // Left & Right penalty boxes
      const boxW = 185;
      const boxH = 380;
      const goalBoxW = 70;
      const goalBoxH = 190;

      ctx.strokeRect(pad, h / 2 - boxH / 2, boxW, boxH);
      ctx.strokeRect(pad, h / 2 - goalBoxH / 2, goalBoxW, goalBoxH);
      ctx.beginPath();
      ctx.arc(pad + 130, h / 2, 95, -0.68, 0.68);
      ctx.stroke();

      ctx.strokeRect(pad + pw - boxW, h / 2 - boxH / 2, boxW, boxH);
      ctx.strokeRect(pad + pw - goalBoxW, h / 2 - goalBoxH / 2, goalBoxW, goalBoxH);
      ctx.beginPath();
      ctx.arc(pad + pw - 130, h / 2, 95, Math.PI - 0.68, Math.PI + 0.68);
      ctx.stroke();
    }),
  );

  // Thai Flag Texture (Trairanga proportions 1:1:2:1:1)
  const flagTex = track(
    makeCanvasTexture(512, 340, maxAnisotropy, (ctx, w, h) => {
      const band = h / 6;
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 0, w, band);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, band, w, band);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(0, band * 2, w, band * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, band * 4, w, band);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, band * 5, w, band);
    }),
  );

  return {
    meadowMat: track(
      new THREE.MeshStandardMaterial({
        color: 0x7bc96f,
        roughness: 0.94,
        metalness: 0.0,
        flatShading: true,
      }),
    ),
    campusBaseMat: track(
      new THREE.MeshStandardMaterial({
        color: 0x8ad66b,
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
    asphaltMat: track(
      new THREE.MeshStandardMaterial({
        color: 0x1f2937,
        roughness: 0.86,
        metalness: 0.05,
      }),
    ),
    sidewalkMat: track(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.84,
        metalness: 0.02,
      }),
    ),
    concreteMat: track(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.85,
        metalness: 0.05,
      }),
    ),
    creamWallMat: track(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        roughness: 0.78,
        metalness: 0.02,
      }),
    ),
    warmWallMat: track(
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        roughness: 0.76,
        metalness: 0.02,
      }),
    ),
    softYellowWallMat: track(
      new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        roughness: 0.74,
        metalness: 0.02,
      }),
    ),
    mintWallMat: track(
      new THREE.MeshStandardMaterial({
        color: 0xd1fae5,
        roughness: 0.75,
        metalness: 0.02,
      }),
    ),
    slateRoofMat: track(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.52,
        metalness: 0.25,
      }),
    ),
    brownRoofMat: track(
      new THREE.MeshStandardMaterial({
        color: 0x9a3412,
        roughness: 0.65,
        metalness: 0.06,
      }),
    ),
    tealRoofMat: track(
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.48,
        metalness: 0.22,
      }),
    ),
    redRoofMat: track(
      new THREE.MeshStandardMaterial({
        color: 0xe11d48,
        roughness: 0.55,
        metalness: 0.14,
      }),
    ),
    whiteCanopyMat: track(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.45,
        metalness: 0.1,
        side: THREE.DoubleSide,
      }),
    ),
    steelMat: track(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.32,
        metalness: 0.78,
      }),
    ),
    goldMat: track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.28,
        metalness: 0.8,
      }),
    ),
    woodMat: track(
      new THREE.MeshStandardMaterial({
        color: 0x92400e,
        roughness: 0.86,
        metalness: 0.0,
      }),
    ),
    windowDayNightMat: track(
      new THREE.MeshStandardMaterial({
        color: 0x1e4e68,
        roughness: 0.22,
        metalness: 0.35,
        emissive: new THREE.Color(0xffcf5c),
        emissiveIntensity: 0.05,
      }),
    ),
    warmInteriorMat: track(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        roughness: 0.4,
        metalness: 0.05,
        emissive: new THREE.Color(0xfbbf24),
        emissiveIntensity: 0.05,
      }),
    ),
    lanternBulbMat: track(
      new THREE.MeshStandardMaterial({
        color: 0xfffbeb,
        roughness: 0.2,
        metalness: 0.0,
        emissive: new THREE.Color(0xfde047),
        emissiveIntensity: 0.08,
      }),
    ),
    headlightMat: track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.2,
        emissive: new THREE.Color(0xfef9c3),
        emissiveIntensity: 0.1,
      }),
    ),
    taillightMat: track(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        roughness: 0.3,
        emissive: new THREE.Color(0xef4444),
        emissiveIntensity: 0.2,
      }),
    ),
    signBoardMat: track(
      new THREE.MeshStandardMaterial({
        map: schoolSignTex,
        roughness: 0.45,
        metalness: 0.1,
        emissive: new THREE.Color(0xfffbeb),
        emissiveMap: schoolSignTex,
        emissiveIntensity: 0.04,
      }),
    ),
    gateArchSignMat: track(
      new THREE.MeshStandardMaterial({
        map: gateArchTex,
        roughness: 0.45,
        metalness: 0.12,
        emissive: new THREE.Color(0xe0f2fe),
        emissiveMap: gateArchTex,
        emissiveIntensity: 0.05,
      }),
    ),
    building5SignMat: track(
      new THREE.MeshStandardMaterial({
        map: building5Tex,
        roughness: 0.45,
        metalness: 0.12,
        emissive: new THREE.Color(0xe0f2fe),
        emissiveMap: building5Tex,
        emissiveIntensity: 0.04,
      }),
    ),
    basketballCourtMat: track(
      new THREE.MeshStandardMaterial({
        map: basketballTex,
        roughness: 0.72,
        metalness: 0.02,
      }),
    ),
    footballPitchMat: track(
      new THREE.MeshStandardMaterial({
        map: footballTex,
        roughness: 0.85,
        metalness: 0.0,
      }),
    ),
    thaiFlagMat: track(
      new THREE.MeshStandardMaterial({
        map: flagTex,
        roughness: 0.65,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    ),
    disposables,
  };
}

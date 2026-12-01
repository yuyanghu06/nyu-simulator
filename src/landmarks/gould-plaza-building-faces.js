// The long west wall of Warren Weaver Hall above the courtyard. The source
// wall has a slight rake and steps back at both ends of this measured run.
export function dressCourantTower({ box, face }) {
  const first = 12.65;
  const last = 51.99;
  const bayCount = 7;
  const pitch = (last - first) / bayCount;
  const wall = (z) => 59.723 + 0.00464 * z;
  const stone = "#978473";
  const stoneLight = "#b4a38f";
  const stoneShade = "#736456";
  const metal = "#353638";
  const glass = ["#455866", "#617482", "#3c4e5c", "#6b7677", "#4a5860"];
  function panel(a, b, low, high, depth, color, surface) {
    face(
      [wall(a) + depth, low, a],
      [wall(a) + depth, high, a],
      [wall(b) + depth, high, b],
      [wall(b) + depth, low, b],
      color,
      surface,
    );
  }

  panel(first, last, 7.86, 50.28, -0.38, metal);
  panel(first, last, 51.0, 53.28, -0.35, stone);
  for (const y of [51.04, 52.88, 53.26])
    panel(first, last, y, y + 0.1, -0.53, stoneLight);

  for (let bay = 0; bay <= bayCount; bay++) {
    const z = first + bay * pitch;
    box(wall(z) - 0.37, 28.62, z, 0.74, 47.85, 0.97, stone);
    box(wall(z) - 0.747, 28.58, z - 0.26, 0.035, 47.65, 0.12, stoneLight);
    box(wall(z) - 0.747, 28.58, z + 0.405, 0.036, 47.65, 0.12, stoneShade);
    for (let y = 8.1; y < 51; y += 1.32)
      box(wall(z) - 0.749, y, z, 0.038, 0.018, 0.93, stoneShade);
    if (bay === bayCount) continue;

    const a = z + 0.51;
    const b = z + pitch - 0.51;
    const w = (b - a) / 3;
    for (let row = 0; row < 11; row++) {
      const low = 8.07 + row * 3.34;
      const lintel = low + 2.58;
      for (let column = 0; column < 3; column++) {
        const left = a + column * w + 0.023;
        const right = left + w - 0.046;
        const tone = (bay + column * 2 + Math.floor(row / 2)) % glass.length;
        panel(left, right, low, lintel, -0.402, glass[tone], "glass");
        panel(
          left,
          right,
          lintel + 0.04,
          low + 3.23,
          -0.411,
          glass[2],
          "glass",
        );
      }
    }

    // Angular top-floor oriels have splayed sides and a deep dark underside.
    const trimPath = [
      [a, -0.43],
      [a + 0.61, -1.57],
      [b - 0.61, -1.57],
      [b, -0.43],
    ];
    for (let i = 1; i < trimPath.length; i++) {
      const [za, da] = trimPath[i - 1];
      const [zb, db] = trimPath[i];
      const xa = wall(za) + da;
      const xb = wall(zb) + db;
      function tier(low, high, color, surface) {
        face(
          [xa, low, za],
          [xa, high, za],
          [xb, high, zb],
          [xb, low, zb],
          color,
          surface,
        );
      }
      tier(46.32, 47.11, stoneShade);
      tier(47.11, 47.24, stoneLight);
      tier(47.24, 50.55, glass[(bay + i) % glass.length], "glass");
      tier(50.55, 51.16, stoneLight);
      face(
        [xa, 46.32, za],
        [xb, 46.32, zb],
        [wall(zb), 46.32, zb],
        [wall(za), 46.32, za],
        metal,
      );
    }
    box(wall((a + b) / 2) - 1.58, 48.9, (a + b) / 2, 0.035, 3.28, 0.08, metal);
  }
}

const rotundaPaneColor = [0.18116, 0.31855, 0.39157];

export function isOldRotundaPane(colors, i) {
  return (
    Math.abs(colors.getX(i) - rotundaPaneColor[0]) < 0.0001 &&
    Math.abs(colors.getY(i) - rotundaPaneColor[1]) < 0.0001 &&
    Math.abs(colors.getZ(i) - rotundaPaneColor[2]) < 0.0001
  );
}

// Follow the measured masonry curve so the new sloped panes end at the old
// stone cap. The existing ground-floor lobby and doors sit below this ring.
export function dressKaufmanRotunda({ face, box }, curve, front) {
  const metal = "#4b5050";
  const bevel = "#89877e";
  const stone = "#aaa79d";
  const cutStone = "#bebbb0";
  const glazing = ["#668291", "#748d99", "#768c94", "#597788", "#879ca1"];
  const first = curve[0][1];
  const last = curve.at(-1)[1];
  // The rotunda's lower ring of windows sits between the entrance soffit
  // and the existing slanted upper glazing.
  for (let i = 0; i < 18; i++) {
    const a = 14.35 + i * 0.917;
    const b = a + 0.87;
    const pane = curve.filter(([, z]) => z > a && z < b);
    const sequence = [[front(a), a], ...pane, [front(b), b]];
    for (let j = 1; j < sequence.length; j++) {
      const [xa, za] = sequence[j - 1];
      const [xb, zb] = sequence[j];
      face(
        [xa + 0.022, 9.34, za],
        [xa + 0.022, 11.41, za],
        [xb + 0.022, 11.41, zb],
        [xb + 0.022, 9.34, zb],
        i % 4 === 0 ? "#657676" : "#465655",
        "glass",
      );
    }
  }
  const faceX = (x, y) => x + Math.max(0.095, 0.73 - (y - 12.35) * 0.093);
  function band(path, low, high, offset, color, surface) {
    for (let i = 1; i < path.length; i++) {
      const [xa, a] = path[i - 1];
      const [xb, b] = path[i];
      face(
        [faceX(xa, low) + offset, low, a],
        [faceX(xa, high) + offset, high, a],
        [faceX(xb, high) + offset, high, b],
        [faceX(xb, low) + offset, low, b],
        color,
        surface,
      );
    }
  }
  band(curve, 12.28, 12.49, 0.08, bevel);
  band(curve, 12.49, 18.73, 0, metal);
  band(curve, 18.73, 21.95, 0, stone);
  band(curve, 18.73, 18.89, 0.1, bevel);
  band(curve, 20.18, 20.28, 0.055, bevel);
  band(curve, 21.87, 22.06, 0.13, cutStone);
  for (let i = 0; i < 18; i++) {
    const pitch = (last - first) / 18;
    const a = first + pitch * i + 0.026;
    const b = a + pitch - 0.052;
    const path = [
      [front(a), a],
      ...curve.filter(([, z]) => a < z && z < b),
      [front(b), b],
    ];
    band(path, 12.55, 15.42, 0.012, glazing[(i + 2) % glazing.length], "glass");
    band(path, 15.49, 18.65, 0.012, glazing[i % glazing.length], "glass");
    const topX = faceX(front(b), 20.98);
    box(topX, 21.01, b, 0.23, 1.72, 0.08, bevel);
  }
}

import * as THREE from "three";

const iron = "#35413e",
  steel = "#8c9590",
  blue = "#20548b";
const cylinder = (r, h, s = 10) => new THREE.CylinderGeometry(r, r, h, s);

function lamp({ part, box, wrap }) {
  part(cylinder(0.17, 0.12, 12), iron, [0, 0.06, 0]);
  part(new THREE.CylinderGeometry(0.09, 0.14, 0.38, 12), iron, [0, 0.3, 0]);
  part(new THREE.CylinderGeometry(0.05, 0.075, 4.1, 10), iron, [0, 2.52, 0]);
  for (const y of [0.49, 0.61, 3.93, 4.14])
    part(cylinder(0.085, 0.065, 10), iron, [0, y, 0]);
  const curve = new THREE.CatmullRomCurve3(
    [
      [0, 4.35, 0],
      [0, 4.71, -0.15],
      [0, 4.88, -0.57],
      [0, 4.77, -0.97],
    ].map((p) => new THREE.Vector3(...p)),
  );
  part(new THREE.TubeGeometry(curve, 12, 0.052, 6, false), iron);
  part(
    new THREE.CylinderGeometry(0.12, 0.28, 0.15, 12),
    iron,
    [0, 4.66, -0.97],
  );
  const globe = new THREE.SphereGeometry(0.185, 12, 8);
  globe.scale(1, 0.77, 1);
  part(globe, "#fff0ce", [0, 4.49, -0.97], "light");
  part(cylinder(0.22, 0.04, 12), iron, [0, 4.35, -0.97]);
  box([0.04, 0.16, 0.04], [0, 4.81, -0.97], iron);
  wrap(15, 1.54, 0.45, 0.077);
  wrap(10, 0.92, 0.18, 0.093);
}

function mailbox({ part, box, art }) {
  for (const x of [-0.25, 0.25]) {
    box([0.095, 0.45, 0.44], [x, 0.225, 0], "#1b4169");
    box([0.17, 0.035, 0.5], [x, 0.02, 0], "#35413e");
  }
  box([0.72, 0.81, 0.6], [0, 0.855, 0], blue);
  const hood = new THREE.CylinderGeometry(
    0.3,
    0.3,
    0.72,
    18,
    1,
    false,
    0,
    Math.PI,
  );
  hood.rotateZ(Math.PI / 2);
  part(hood, "#285f96", [0, 1.26, 0]);
  box([0.59, 0.085, 0.016], [0, 1.272, 0.309], "#142c43");
  box([0.6, 0.035, 0.09], [0, 1.218, 0.334], "#3a6c9a");
  for (const x of [-0.286, 0.286])
    box([0.018, 0.58, 0.018], [x, 0.86, 0.312], "#173f68");
  for (const y of [0.56, 1.14])
    box([0.58, 0.018, 0.018], [0, y, 0.312], "#173f68");
  for (const x of [-0.12, 0.12])
    box([0.035, 0.04, 0.055], [x, 1.19, 0.338], steel);
  box([0.27, 0.025, 0.025], [0, 1.19, 0.373], steel);
  art(0, [0, 0.92, 0.325], 0.45, 0.38);
  art(1, [-0.367, 0.92, 0], 0.29, 0.38, -Math.PI / 2);
  art(7, [0.367, 0.8, 0.01], 0.49, 0.28, Math.PI / 2, -0.06);
  art(11, [0.16, 0.64, 0.327], 0.18, 0.13, 0, 0.12);
  box([0.03, 0.06, 0.025], [0.23, 0.71, 0.333], steel);
}

function utility({ part, box, art }) {
  box([0.68, 0.1, 0.45], [0, 0.05, 0], "#555e53");
  box([0.64, 1.29, 0.41], [0, 0.725, 0], "#7c8977");
  box([0.69, 0.055, 0.45], [0, 1.395, 0], "#657561");
  for (const x of [-0.285, 0.285])
    box([0.012, 1.16, 0.015], [x, 0.745, 0.213], "#586651");
  for (const y of [0.19, 1.3])
    box([0.57, 0.012, 0.015], [0, y, 0.213], "#586651");
  box([0.035, 0.13, 0.035], [0.22, 0.76, 0.235], steel);
  for (let y = 0.24; y < 1.3; y += 0.13)
    box([0.012, 0.035, 0.27], [0.327, y, -0.015], "#485947");
  art(2, [0.01, 1.095, 0.23], 0.36, 0.43, 0, -0.055);
  art(13, [-0.01, 0.52, 0.231], 0.56, 0.42);
  art(10, [-0.33, 0.89, 0.03], 0.25, 0.25, -Math.PI / 2, 0.03);
  part(cylinder(0.026, 0.07, 6), steel, [0.2, 1.46, 0]);
}

function notice({ box, art }) {
  for (const x of [-0.43, 0.43]) {
    box([0.065, 2.16, 0.075], [x, 1.08, 0], iron);
    box([0.19, 0.025, 0.22], [x, 0.015, 0], steel);
  }
  box([1.06, 1.31, 0.095], [0, 1.42, 0], "#5c5c4a");
  for (const x of [-0.51, 0.51]) box([0.055, 1.36, 0.13], [x, 1.42, 0], iron);
  for (const y of [0.75, 2.09]) box([1.09, 0.055, 0.13], [0, y, 0], iron);
  box([1.14, 0.075, 0.26], [0, 2.17, 0], iron);
  art(12, [0, 1.42, 0.052], 0.97, 1.23);
  art(14, [0, 1.42, -0.052], 0.97, 1.23, Math.PI);
  art(5, [0.27, 1.61, 0.061], 0.31, 0.4, 0, 0.09);
  art(8, [-0.05, 0.805, 0.079], 0.46, 0.1);
}

function hydrant({ part, box, art }) {
  part(cylinder(0.18, 0.08, 12), "#505e57", [0, 0.04, 0]);
  part(cylinder(0.12, 0.53, 10), "#9e493b", [0, 0.33, 0]);
  for (const y of [0.12, 0.52])
    part(cylinder(0.146, 0.055, 12), "#af5948", [0, y, 0]);
  const bonnet = new THREE.SphereGeometry(
    0.145,
    10,
    6,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2,
  );
  part(bonnet, "#acb0a3", [0, 0.64, 0]);
  part(cylinder(0.14, 0.06, 10), steel, [0, 0.62, 0]);
  part(new THREE.CylinderGeometry(0.04, 0.055, 0.09, 5), steel, [0, 0.815, 0]);
  const cross = cylinder(0.081, 0.42, 8);
  cross.rotateZ(Math.PI / 2);
  part(cross, "#acb0a3", [0, 0.44, 0]);
  const outlet = cylinder(0.09, 0.16, 8);
  outlet.rotateX(Math.PI / 2);
  part(outlet, "#687771", [0, 0.4, 0.17]);
  box([0.1, 0.025, 0.035], [0, 0.4, 0.26], steel);
  art(9, [0, 0.26, 0.124], 0.16, 0.13);
}

export const sidewalkModels = { lamp, mailbox, utility, notice, hydrant };

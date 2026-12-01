import mapData from "./data/map.json";
const $ = (id) => document.getElementById(id);
const colors = {
  street: "#f6f0e8",
  building: "#d3cad6",
  buildingEdge: "#b7aabf",
  park: "#b7c9ac",
  parkEdge: "#91aa8c",
  path: "#f6f0e1",
  water: "#8bb7ba",
  waterEdge: "#6198a0",
  ink: "#3c294d",
  campus: "#68458a",
  neighborhood: "#a75c43",
  marker: "#fbf2e6",
};
export function createMapUI({
  world,
  scenes,
  player,
  travel,
  settings,
  routeTarget,
  bikeStations,
}) {
  let pin;
  const mapCenter = [5, 73];
  const destinations = [
    ...world.landmarks.map((p) => ({
      ...p,
      category: "Campus",
      spawn: p.spawn || p.position,
    })),
    ...scenes.points.map((p) => ({
      ...p,
      category: "Around the square",
      spawn: p.spawn || [
        p.position[0] + 2.5,
        p.position[1],
        p.position[2] + 2.5,
      ],
    })),
    ...bikeStations,
  ];
  const renderList = () => {
    const query = $("place-search").value.toLowerCase();
    const list = $("destinations");
    list.replaceChildren();
    for (const place of destinations.filter((p) =>
      `${p.name} ${p.description}`.toLowerCase().includes(query),
    )) {
      const button = document.createElement("button");
      button.className = "destination";
      const name = document.createElement("strong");
      name.textContent = place.name;
      const subtitle = document.createElement("span");
      subtitle.textContent = place.description;
      button.append(name, subtitle);
      button.addEventListener("click", () => travel(place));
      list.append(button);
    }
    if (!list.children.length) {
      const note = document.createElement("p");
      note.textContent = "No places found. Try “park” or “matcha”.";
      list.append(note);
    }
  };
  $("place-search").addEventListener("input", renderList);
  renderList();
  function draw(canvas, mini) {
    const ctx = canvas.getContext("2d"),
      w = canvas.width,
      h = canvas.height;
    const scale = mini ? w / 320 : Math.min(w / 570, h / 550);
    const [cx, cz] = mini ? [player.position.x, player.position.z] : mapCenter;
    const heading = mini && settings?.northUp === false ? player.yaw : 0;
    const sin = Math.sin(heading);
    const cos = Math.cos(heading);
    const project = ([x, z]) => {
      const dx = x - cx;
      const dz = z - cz;
      return [
        w / 2 + (dx * cos - dz * sin) * scale,
        h / 2 + (dx * sin + dz * cos) * scale,
      ];
    };
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = colors.street;
    ctx.fillRect(0, 0, w, h);
    function polygon(points, fill, stroke) {
      if (!points.length) return;
      ctx.beginPath();
      points.forEach((p, i) => {
        const q = project(p);
        if (i) ctx.lineTo(...q);
        else ctx.moveTo(...q);
      });
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
    polygon(mapData.parkOutline, colors.park, colors.parkEdge);
    ctx.strokeStyle = colors.path;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3.5 * scale;
    for (const path of mapData.parkPaths) {
      ctx.beginPath();
      path.forEach((point, i) => {
        const p = project(point);
        if (i) ctx.lineTo(...p);
        else ctx.moveTo(...p);
      });
      ctx.stroke();
    }
    const center = [-10.6, -0.8];
    for (const polygonData of world.collision.footprints || [])
      polygon(polygonData, colors.building, colors.buildingEdge);
    const fountain = project(center);
    ctx.beginPath();
    ctx.arc(...fountain, 14 * scale, 0, Math.PI * 2);
    ctx.fillStyle = colors.water;
    ctx.fill();
    ctx.strokeStyle = colors.waterEdge;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    for (const place of destinations) {
      const p = project([place.position[0], place.position[2]]);
      ctx.beginPath();
      ctx.arc(...p, mini ? 3.2 : 5, 0, Math.PI * 2);
      ctx.fillStyle =
        place.category === "Bike stations"
          ? "#1766a3"
          : place.category === "Campus"
            ? colors.campus
            : colors.neighborhood;
      ctx.fill();
      ctx.strokeStyle = colors.marker;
      ctx.lineWidth = mini ? 1 : 1.5;
      ctx.stroke();
    }
    if (!mini) {
      const labels = {
        arch: "Arch",
        bobst: "Bobst Library",
        stern: "Stern",
        kimmel: "Kimmel",
      };
      ctx.font = "600 13px system-ui";
      ctx.fillStyle = colors.ink;
      ctx.strokeStyle = colors.street;
      ctx.lineWidth = 2.5;
      ctx.textAlign = "center";
      for (const place of world.landmarks) {
        const label = labels[place.id];
        if (!label) continue;
        const [x, y] = project([place.position[0], place.position[2]]);
        // The Arch's bike station sits directly north of its landmark pin.
        const labelX = place.id === "arch" ? x + 24 : x;
        ctx.strokeText(label, labelX, y - 13);
        ctx.fillText(label, labelX, y - 13);
      }
    }
    const bike = player.bicyclePosition;
    if (bike) {
      const [x, y] = project([bike.x, bike.z]);
      ctx.beginPath();
      ctx.arc(x - 3, y + 2, 3, 0, Math.PI * 2);
      ctx.moveTo(x + 6, y + 2);
      ctx.arc(x + 3, y + 2, 3, 0, Math.PI * 2);
      ctx.moveTo(x - 3, y + 2);
      ctx.lineTo(x, y - 3);
      ctx.lineTo(x + 3, y + 2);
      ctx.strokeStyle = colors.ink;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    const marker = routeTarget?.();
    if (marker) {
      const point = project([marker.spawn[0], marker.spawn[2]]);
      ctx.beginPath();
      ctx.arc(...point, mini ? 7 : 10, 0, Math.PI * 2);
      ctx.strokeStyle = colors.campus;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    if (pin) {
      const [x, y] = project(pin);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = colors.neighborhood;
      ctx.strokeStyle = colors.marker;
      ctx.lineWidth = 2;
      ctx.fillRect(-5, -5, 10, 10);
      ctx.strokeRect(-5, -5, 10, 10);
      ctx.restore();
    }
    const p = project([player.position.x, player.position.z]);
    ctx.save();
    ctx.translate(...p);
    ctx.rotate(heading - player.yaw);
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(-6.5, 7);
    ctx.lineTo(0, 4.6);
    ctx.lineTo(6.5, 7);
    ctx.closePath();
    ctx.fillStyle = colors.ink;
    ctx.strokeStyle = colors.marker;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    const nx = mini && heading ? w / 2 + Math.sin(heading) * 88 : w - 24;
    const ny = mini && heading ? h / 2 - Math.cos(heading) * 88 : 24;
    ctx.beginPath();
    ctx.arc(nx, ny, 12, 0, Math.PI * 2);
    ctx.fillStyle = colors.marker;
    ctx.fill();
    ctx.strokeStyle = colors.buildingEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = "700 12px system-ui";
    ctx.fillStyle = colors.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", nx, ny + 0.6);
    ctx.textBaseline = "alphabetic";
  }
  $("campus-map").addEventListener("click", (event) => {
    const canvas = $("campus-map"),
      rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) * canvas.width) / rect.width;
    const y = ((event.clientY - rect.top) * canvas.height) / rect.height;
    const scale = Math.min(canvas.width / 570, canvas.height / 550);
    const found = destinations
      .map((p) => ({
        place: p,
        distance: Math.hypot(
          x - canvas.width / 2 - (p.position[0] - 5) * scale,
          y - canvas.height / 2 - (p.position[2] - 73) * scale,
        ),
      }))
      .sort((a, b) => a.distance - b.distance)[0];
    if (found?.distance < 24) return travel(found.place);
    pin = [
      mapCenter[0] + (x - canvas.width / 2) / scale,
      mapCenter[1] + (y - canvas.height / 2) / scale,
    ];
    $("map-pin-actions").hidden = false;
  });
  $("travel-pin").addEventListener("click", () => {
    if (!pin) return;
    const position = [pin[0], 0, pin[1]];
    travel({ name: "Map pin", spawn: position, position });
  });
  $("clear-pin").addEventListener("click", () => {
    pin = undefined;
    $("map-pin-actions").hidden = true;
  });
  return {
    destinations,
    area() {
      const { x, z } = player.position;
      let closest;
      let distance = 20;
      for (const place of world.landmarks) {
        const next = Math.min(
          Math.hypot(x - place.spawn[0], z - place.spawn[2]),
          Math.hypot(x - place.position[0], z - place.position[2]),
        );
        if (next >= distance) continue;
        closest = place;
        distance = next;
      }
      return (
        closest?.name ??
        (Math.abs(x) < 100 && z > -45 && z < 79
          ? "Washington Square Park"
          : "Greenwich Village")
      );
    },
    draw() {
      draw($("minimap"), true);
      if ($("map-dialog").open) draw($("campus-map"), false);
    },
  };
}

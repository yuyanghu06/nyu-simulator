import mapData from "./data/map.json";
const $ = (id) => document.getElementById(id);
export function createMapUI({ world, scenes, player, travel }) {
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
    const cx = mini ? player.position.x : 5,
      cz = mini ? player.position.z : 73;
    const project = (p) => [
      w / 2 + (p[0] - cx) * scale,
      h / 2 + (p[1] - cz) * scale,
    ];
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#e9e3d7";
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
    polygon(mapData.parkOutline, "#b9ca9c", "#a2b887");
    ctx.strokeStyle = "#eee8d8";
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
      polygon(polygonData, "#c9c0b0", "#b8af9e");
    const fountain = project(center);
    ctx.beginPath();
    ctx.arc(...fountain, 14 * scale, 0, Math.PI * 2);
    ctx.fillStyle = "#a4c7cf";
    ctx.fill();
    for (const place of destinations) {
      const p = project([place.position[0], place.position[2]]);
      ctx.beginPath();
      ctx.arc(...p, mini ? 3 : 5, 0, Math.PI * 2);
      ctx.fillStyle = place.category === "Campus" ? "#7440ad" : "#c37643";
      ctx.fill();
      if (
        !mini &&
        (place.id === "arch" ||
          place.id === "bobst" ||
          place.id === "stern" ||
          place.id === "kimmel")
      ) {
        ctx.font = "500 13px system-ui";
        ctx.fillStyle = "#453b4b";
        ctx.textAlign = "center";
        ctx.fillText(
          place.name.replace("Washington Square ", ""),
          p[0],
          p[1] - 12,
        );
      }
    }
    const p = project([player.position.x, player.position.z]);
    ctx.save();
    ctx.translate(...p);
    ctx.rotate(-player.yaw);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(-6, 7);
    ctx.lineTo(0, 4);
    ctx.lineTo(6, 7);
    ctx.closePath();
    ctx.fillStyle = "#4e167c";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.font = "600 13px system-ui";
    ctx.fillStyle = "#5f5860";
    ctx.textAlign = "right";
    ctx.fillText("N", w - 15, 24);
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
    if (found?.distance < 24) travel(found.place);
  });
  return {
    destinations,
    draw() {
      draw($("minimap"), true);
      if ($("map-dialog").open) draw($("campus-map"), false);
    },
  };
}

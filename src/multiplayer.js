const projectUrl = import.meta.env?.SUPABASE_URL;
const publishableKey = import.meta.env?.SUPABASE_PUBLISHABLE_KEY;
const room = import.meta.env?.DEV ? "nyu-sim:local:v1" : "nyu-sim:campus:v1";
const sendInterval = 125;
const idleRefreshInterval = 1500;
const playerIdPattern =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const shirts = new Set(["#7a43d1", "#f2eee5", "#e67352", "#39765a", "#30303d"]);

function within(value, min, max) {
  return Number.isFinite(value) && value >= min && value <= max;
}

function readPose(data, bounds) {
  if (!data || typeof data !== "object") return;
  const { x, y, z, facing, speed, grounded, velocityY, shirt } = data;
  if (
    !within(x, bounds.minX, bounds.maxX) ||
    !within(y, -1, 16) ||
    !within(z, bounds.minZ, bounds.maxZ) ||
    !within(facing, -Math.PI, Math.PI) ||
    !within(speed, 0, 16) ||
    typeof grounded !== "boolean" ||
    !within(velocityY, -32, 12) ||
    !shirts.has(shirt)
  )
    return;
  return { x, y, z, facing, speed, grounded, velocityY, shirt };
}

function poseChanged(pose, last) {
  return (
    !last ||
    Math.hypot(pose.x - last.x, pose.y - last.y, pose.z - last.z) > 0.02 ||
    Math.abs(pose.facing - last.facing) > 0.015 ||
    Math.abs(pose.speed - last.speed) > 0.05 ||
    Math.abs(pose.velocityY - last.velocityY) > 0.05 ||
    pose.grounded !== last.grounded ||
    pose.shirt !== last.shirt
  );
}

export function joinCampus({ bounds, getPose, onPose, onLeave, onStatus }) {
  let state;
  let closed = false;
  let client;
  let channel;
  let playerId;
  let joinVersion = 0;
  let sequence = 0;
  let peers = new Set();
  const lastSequences = new Map();
  let snapshotNeeded = false;
  let requestPeerPoses = false;
  let snapshotTimer;
  let lastSent = -Infinity;
  let lastPose;
  let reportedPeers = 0;

  function report(next) {
    const count = next === "online" ? peers.size : 0;
    if (next === state && count === reportedPeers) return;
    state = next;
    reportedPeers = count;
    onStatus({ state, peers: count });
  }

  function clearPeers() {
    clearTimeout(snapshotTimer);
    snapshotTimer = undefined;
    for (const id of peers) onLeave(id);
    peers.clear();
    lastSequences.clear();
    lastPose = undefined;
    snapshotNeeded = false;
    requestPeerPoses = false;
  }

  function syncPeers() {
    if (closed || channel.state !== "joined") return;
    const current = new Set(
      Object.entries(channel.presenceState())
        .filter(
          ([id, entries]) =>
            id !== playerId &&
            playerIdPattern.test(id) &&
            Array.isArray(entries) &&
            entries.some((entry) => entry?.playerId === id),
        )
        .map(([id]) => id),
    );
    for (const id of peers) {
      if (!current.has(id)) {
        lastSequences.delete(id);
        onLeave(id);
      }
    }
    const newPeer = [...current].some((id) => !peers.has(id));
    peers = current;
    if (state === "online") {
      report("online");
      if (newPeer) publishSnapshot();
    }
  }

  function receivePose({ payload }) {
    if (closed || state !== "online" || channel.state !== "joined" || !payload)
      return;
    const { id, seq } = payload;
    if (!peers.has(id) || !Number.isSafeInteger(seq) || seq <= 0) return;
    const lastSequence = lastSequences.get(id) ?? 0;
    if (seq <= lastSequence) return;
    const pose = readPose(payload, bounds);
    if (!pose) return;
    lastSequences.set(id, seq);
    onPose(id, pose);
    if (payload.requestPose === true) publishSnapshot();
  }

  function publishPose(now) {
    if (
      closed ||
      state !== "online" ||
      !peers.size ||
      now - lastSent < sendInterval ||
      !client?.isConnected() ||
      channel.state !== "joined"
    )
      return;
    const current = getPose();
    if (!current) return;
    const facing = Math.atan2(
      Math.sin(current.facing),
      Math.cos(current.facing),
    );
    const pose = readPose({ ...current, facing }, bounds);
    if (
      !pose ||
      (!snapshotNeeded &&
        !poseChanged(pose, lastPose) &&
        now - lastSent < idleRefreshInterval)
    )
      return;
    lastPose = pose;
    lastSent = now;
    snapshotNeeded = false;
    const requestPose = requestPeerPoses;
    requestPeerPoses = false;
    void channel
      .send({
        type: "broadcast",
        event: "pose",
        payload: { id: playerId, seq: ++sequence, requestPose, ...pose },
      })
      .catch(() => {});
  }

  function publishSnapshot() {
    if (!peers.size) return;
    snapshotNeeded = true;
    const now = performance.now();
    const delay = sendInterval - (now - lastSent);
    if (delay <= 0) {
      publishPose(now);
    } else if (snapshotTimer === undefined) {
      snapshotTimer = setTimeout(() => {
        snapshotTimer = undefined;
        if (snapshotNeeded) publishPose(performance.now());
      }, Math.ceil(delay));
    }
  }

  async function trackPlayer() {
    const version = ++joinVersion;
    try {
      const result = await channel.track({ playerId });
      if (closed || version !== joinVersion) return;
      if (result === "ok") {
        // Peers can still know our ID when the socket rejoins quickly.
        requestPeerPoses = true;
        report("online");
        publishSnapshot();
        return;
      }
    } catch {
      // The local game continues if our presence cannot be registered.
    }
    if (!closed && version === joinVersion) {
      clearPeers();
      report("offline");
    }
  }

  async function connect() {
    const { RealtimeClient } = await import("@supabase/realtime-js");
    if (closed) return;
    playerId = crypto.randomUUID();
    client = new RealtimeClient(
      projectUrl.replace(/^https:/, "wss:") + "/realtime/v1",
      { params: { apikey: publishableKey } },
    );
    channel = client.channel(room, {
      config: {
        broadcast: { ack: false, self: false },
        presence: { key: playerId },
      },
    });
    channel.on("presence", { event: "sync" }, syncPeers);
    channel.on("broadcast", { event: "pose" }, receivePose);
    channel.subscribe((status) => {
      if (closed) return;
      if (status === "SUBSCRIBED") {
        void trackPlayer();
      } else {
        joinVersion++;
        clearPeers();
        report("offline");
      }
    });
  }

  if (projectUrl && publishableKey) {
    report("connecting");
    void connect().catch(() => {
      if (!closed) report("offline");
    });
  } else {
    report("disabled");
  }

  return {
    tick: publishPose,
    close() {
      if (closed) return;
      closed = true;
      clearPeers();
      if (client) void client.removeAllChannels().catch(() => {});
    },
  };
}

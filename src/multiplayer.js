import { createCampusTag } from "./campus-tag.js";
import {
  campusAppearancePalettes,
  readCampusAppearance,
} from "./character-appearance.js";

const projectUrl = import.meta.env?.SUPABASE_URL;
const publishableKey = import.meta.env?.SUPABASE_PUBLISHABLE_KEY;
const room = import.meta.env?.DEV ? "nyu-sim:local:v1" : "nyu-sim:campus:v1";
const sendInterval = 125;
const idleRefreshInterval = 1500;
const playerIdPattern =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const tagEvents = new Set([
  "invite",
  "accept",
  "decline",
  "start",
  "touch",
  "leave",
]);

export function readGuestName(value) {
  if (typeof value !== "string" || value.length > 60) return "";
  const name = value.normalize("NFKC").trim();
  return /^[\p{L}\p{N}][\p{L}\p{N} ._'-]{0,23}$/u.test(name) ? name : "";
}

function within(value, min, max) {
  return Number.isFinite(value) && value >= min && value <= max;
}

function readPose(data, bounds) {
  if (!data || typeof data !== "object") return;
  const { x, y, z, facing, speed, grounded, velocityY, shirt } = data;
  if (
    !within(x, bounds.minX, bounds.maxX) ||
    !within(y, -1, 32) ||
    !within(z, bounds.minZ, bounds.maxZ) ||
    !within(facing, -Math.PI, Math.PI) ||
    !within(speed, 0, 25) ||
    typeof grounded !== "boolean" ||
    !within(velocityY, -32, 15) ||
    !campusAppearancePalettes.shirt.includes(shirt)
  )
    return;
  return {
    x,
    y,
    z,
    facing,
    speed,
    grounded,
    velocityY,
    shirt,
    name: readGuestName(data.name),
    appearance: readCampusAppearance({ ...data.appearance, shirt }),
    tag: data.tag === true,
  };
}

function poseChanged(pose, last) {
  return (
    !last ||
    Math.hypot(pose.x - last.x, pose.y - last.y, pose.z - last.z) > 0.02 ||
    Math.abs(pose.facing - last.facing) > 0.015 ||
    Math.abs(pose.speed - last.speed) > 0.05 ||
    Math.abs(pose.velocityY - last.velocityY) > 0.05 ||
    pose.grounded !== last.grounded ||
    pose.name !== last.name ||
    Object.keys(campusAppearancePalettes).some(
      (key) => pose.appearance[key] !== last.appearance[key],
    )
  );
}

export function joinCampus({
  bounds,
  getPose,
  onPose,
  onLeave,
  onStatus,
  onTag = () => {},
}) {
  let state;
  let closed = false;
  let client;
  let channel;
  let playerId;
  let joinVersion = 0;
  let sequence = 0;
  let peers = new Set();
  const lastSequences = new Map();
  const peerPoses = new Map();
  const tagSequences = new Map();
  let tagSequence = 0;
  const tag = createCampusTag({
    getId: () => playerId,
    getPose,
    peerPoses,
    onChange: onTag,
    send(message) {
      if (!roomIsReady()) return;
      const payload = { ...message, from: playerId, seq: ++tagSequence };
      void channel
        .send({ type: "broadcast", event: "tag", payload })
        .catch(() => {});
    },
  });

  function roomIsReady() {
    return !closed && state === "online" && channel.state === "joined";
  }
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
    peerPoses.clear();
    tagSequences.clear();
    tag.reset();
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
        peerPoses.delete(id);
        tagSequences.delete(id);
        tag.peerLeft(id);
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
    if (!roomIsReady() || !payload) return;
    const { id, seq } = payload;
    if (!peers.has(id) || !Number.isSafeInteger(seq) || seq <= 0) return;
    const lastSequence = lastSequences.get(id) ?? 0;
    if (seq <= lastSequence) return;
    const pose = readPose(payload, bounds);
    if (!pose) return;
    lastSequences.set(id, seq);
    peerPoses.set(id, { pose, seenAt: performance.now() });
    onPose(id, pose);
    if (payload.requestPose === true) publishSnapshot();
  }

  function receiveTag({ payload }) {
    if (!roomIsReady() || !payload) return;
    const { type, roundId, from, to, seq, revision } = payload;
    if (
      !tagEvents.has(type) ||
      to !== playerId ||
      !peers.has(from) ||
      !peerPoses.get(from)?.pose.tag ||
      typeof roundId !== "string" ||
      !playerIdPattern.test(roundId) ||
      !Number.isSafeInteger(seq) ||
      seq <= (tagSequences.get(from) ?? 0) ||
      (type === "touch" && (!Number.isSafeInteger(revision) || revision < 1))
    )
      return;
    tagSequences.set(from, seq);
    tag.receive({ type, roundId, from, revision });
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
    const pose = readPose({ ...current, facing, tag: true }, bounds);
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
    channel.on("broadcast", { event: "tag" }, receiveTag);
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
    tick(now) {
      publishPose(now);
      tag.tick(now);
    },
    inviteTag: tag.invite,
    acceptTag: tag.accept,
    declineTag: tag.decline,
    leaveTag: tag.leave,
    close() {
      if (closed) return;
      closed = true;
      clearPeers();
      if (client) void client.removeAllChannels().catch(() => {});
    },
  };
}

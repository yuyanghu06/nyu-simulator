const inviteRange = 16;
const inviteWindow = 15_000;
const countdown = 3_000;
const roundLength = 180_000;
const touchRange = 1.35;
const resetRange = 2.8;
const recentWindow = 3_000;

function distance(a, b) {
  if (!a || !b || Math.abs(a.y - b.y) > 1.4) return Infinity;
  return Math.hypot(a.x - b.x, a.z - b.z);
}

// The inviter judges casual contact from the positions received in the room.
// The public transport cannot authenticate a player's reported position.
export function createCampusTag({
  getId,
  getPose,
  peerPoses,
  send,
  onChange,
  clock = () => performance.now(),
  newId = () => crypto.randomUUID(),
}) {
  let match;
  let previous;

  function notify(now = clock(), override) {
    const peer = peerPoses.get(match?.peerId)?.pose;
    let phase = override ?? match?.phase ?? "idle";
    let remaining = 0;
    if (phase === "round") {
      phase = now < match.startsAt ? "countdown" : "playing";
      const until = phase === "countdown" ? match.startsAt : match.endsAt;
      remaining = Math.max(0, Math.ceil((until - now) / 1_000));
    } else if (phase === "waiting" || phase === "invited") {
      remaining = Math.max(0, Math.ceil((match.expiresAt - now) / 1_000));
    }
    const status = {
      phase,
      peerName: peer?.name || "Campus player",
      isIt: match?.it === getId() && Boolean(match?.it),
      remaining,
      outgoing: match?.hostId === getId() && Boolean(match?.hostId),
    };
    if (
      previous &&
      Object.keys(status).every((key) => status[key] === previous[key])
    )
      return;
    previous = status;
    onChange(status);
  }

  function sendToPeer(type, extra = {}) {
    send({ type, roundId: match.id, to: match.peerId, ...extra });
  }

  function nearbyDistance(peerId, now) {
    const peer = peerPoses.get(peerId);
    if (!peer?.pose.tag || now - peer.seenAt > recentWindow) return Infinity;
    return distance(getPose(), peer.pose);
  }

  function begin(hostId, peerId, id, phase, now) {
    match = {
      id,
      phase,
      hostId,
      peerId,
      expiresAt: now + inviteWindow,
    };
    notify(now);
  }

  function start(now) {
    match.phase = "round";
    match.it = match.hostId;
    match.armed = false;
    match.revision = 0;
    match.startsAt = now + countdown;
    match.endsAt = match.startsAt + roundLength;
    notify(now);
  }

  function clear() {
    match = undefined;
    notify();
  }

  function canInvite() {
    return !match || match.phase === "finished";
  }

  function invite() {
    if (!canInvite()) return false;
    const now = clock();
    let nearest = inviteRange;
    let target;
    for (const id of peerPoses.keys()) {
      const gap = nearbyDistance(id, now);
      if (gap >= nearest) continue;
      nearest = gap;
      target = id;
    }
    if (!target) {
      match = undefined;
      notify(now, "unavailable");
      return false;
    }
    begin(getId(), target, newId(), "waiting", now);
    sendToPeer("invite");
    return true;
  }

  function accept() {
    if (match?.phase !== "invited") return false;
    const now = clock();
    if (
      now >= match.expiresAt ||
      nearbyDistance(match.peerId, now) > inviteRange
    ) {
      sendToPeer("decline");
      clear();
      return false;
    }
    match.phase = "waiting";
    sendToPeer("accept");
    notify(now);
    return true;
  }

  function decline() {
    if (match?.phase !== "invited") return false;
    sendToPeer("decline");
    clear();
    return true;
  }

  function leave() {
    if (!match) return false;
    if (match.phase !== "finished") sendToPeer("leave");
    clear();
    return true;
  }

  function receive(message) {
    const now = clock();
    const { type, from, roundId } = message;
    if (type === "invite") {
      const simultaneous =
        match?.phase === "waiting" &&
        match.hostId === getId() &&
        match.peerId === from &&
        from < getId();
      if (
        !(canInvite() || simultaneous) ||
        nearbyDistance(from, now) > inviteRange
      )
        return;
      begin(from, from, roundId, "invited", now);
      return;
    }
    if (!match || match.id !== roundId || match.peerId !== from) return;
    const host = getId() === match.hostId;
    if (type === "leave" || (type === "decline" && match.phase === "waiting")) {
      clear();
    } else if (
      type === "accept" &&
      host &&
      match.phase === "waiting" &&
      now < match.expiresAt &&
      nearbyDistance(from, now) <= inviteRange
    ) {
      start(now);
      sendToPeer("start");
    } else if (
      type === "start" &&
      !host &&
      match.phase === "waiting" &&
      now < match.expiresAt
    ) {
      start(now);
    } else if (
      type === "touch" &&
      !host &&
      match.phase === "round" &&
      now < match.endsAt &&
      message.revision > match.revision
    ) {
      match.revision = message.revision;
      match.it = match.revision % 2 ? getId() : match.hostId;
      notify(now);
    }
  }

  function tick(now) {
    if (!match || match.phase === "finished") return;
    if (match.phase !== "round") {
      if (now >= match.expiresAt) clear();
      else notify(now);
      return;
    }
    if (now >= match.endsAt) {
      match.phase = "finished";
    } else if (now >= match.startsAt && match.hostId === getId()) {
      const gap = nearbyDistance(match.peerId, now);
      if (Number.isFinite(gap) && gap > resetRange) match.armed = true;
      if (match.armed && gap <= touchRange) {
        match.armed = false;
        match.revision += 1;
        match.it = match.revision % 2 ? match.peerId : match.hostId;
        sendToPeer("touch", { revision: match.revision });
      }
    }
    notify(now);
  }

  return {
    invite,
    accept,
    decline,
    leave,
    receive,
    tick,
    reset: clear,
    peerLeft(id) {
      if (match?.peerId === id) clear();
    },
  };
}

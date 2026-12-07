/* 서울 지하철 실시간 열차 위치 — 노선도·열차·여행 모드 엔진
   외부 라이브러리 없음. 데이터: assets/lines.js (window.SUBWAY_LINES) */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var VB = 1000;
  var PAD = 36;
  var MINUTES_PER_SEGMENT = 2.1;

  var state = {
    lines: [],
    lineByNo: {},
    stationIndex: {}, // 이름 → {name, lat, lng, lines:[no], x, y}
    view: { x: 0, y: 0, k: 1 },
    visible: new Set(),
    trains: [],
    mode: "sim",
    liveFilter: "all",
    travel: null,
    raf: 0,
    lastTick: 0,
    pov: false,
    selected: null,
  };

  var el = {};
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── 유틸 ─────────────────────────────────────────────── */
  function svg(tag, attrs) {
    var node = document.createElementNS(NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        node.setAttribute(k, attrs[k]);
      });
    }
    return node;
  }

  function normName(name) {
    return String(name || "").trim().replace(/\s+/g, "").replace(/역$/, "");
  }

  function lookupStation(name) {
    var key = normName(name);
    if (!key) return null;
    if (state.aliasIndex[key]) return state.aliasIndex[key];
    return null;
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function fmtTime(d) {
    var p = function (n) {
      return String(n).padStart(2, "0");
    };
    return p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds());
  }

  function haversine(a, b) {
    var R = 6371;
    var dLat = ((b.lat - a.lat) * Math.PI) / 180;
    var dLng = ((b.lng - a.lng) * Math.PI) / 180;
    var la1 = (a.lat * Math.PI) / 180;
    var la2 = (b.lat * Math.PI) / 180;
    var h =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  /* ── 준비: 좌표계와 인덱스 ────────────────────────────── */
  function buildIndex() {
    var bounds = { minLat: 90, maxLat: -90, minLng: 180, maxLng: -180 };
    state.lines = SUBWAY_LINES.lines.map(function (line) {
      return {
        no: line.no,
        name: line.name,
        color: line.color,
        stations: line.stations,
        lengthKm: line.lengthKm,
        minutes: line.minutes,
      };
    });
    state.lines.forEach(function (line) {
      state.lineByNo[line.no] = line;
      line.stations.forEach(function (st) {
        bounds.minLat = Math.min(bounds.minLat, st.lat);
        bounds.maxLat = Math.max(bounds.maxLat, st.lat);
        bounds.minLng = Math.min(bounds.minLng, st.lng);
        bounds.maxLng = Math.max(bounds.maxLng, st.lng);
        var key = st.name;
        if (!state.stationIndex[key]) {
          state.stationIndex[key] = { name: st.name, lat: st.lat, lng: st.lng, lines: [], x: 0, y: 0 };
        }
        if (state.stationIndex[key].lines.indexOf(line.no) === -1) {
          state.stationIndex[key].lines.push(line.no);
        }
      });
    });

    // 위경도 → viewBox 좌표. 경도는 위도에 따른 축소를 반영해 형태를 유지한다.
    var latMid = ((bounds.minLat + bounds.maxLat) / 2) * (Math.PI / 180);
    var spanX = (bounds.maxLng - bounds.minLng) * Math.cos(latMid);
    var spanY = bounds.maxLat - bounds.minLat;
    var scale = (VB - PAD * 2) / Math.max(spanX, spanY);
    state.project = function (lat, lng) {
      return {
        x: PAD + (lng - bounds.minLng) * Math.cos(latMid) * scale + ((VB - PAD * 2) - spanX * scale) / 2,
        y: PAD + (bounds.maxLat - lat) * scale + ((VB - PAD * 2) - spanY * scale) / 2,
      };
    };
    Object.keys(state.stationIndex).forEach(function (k) {
      var st = state.stationIndex[k];
      var p = state.project(st.lat, st.lng);
      st.x = p.x;
      st.y = p.y;
    });

    state.lines.forEach(function (line) {
      line.cum = [0];
      line.pts = line.stations.map(function (st) {
        var p = state.project(st.lat, st.lng);
        return { x: p.x, y: p.y };
      });
      for (var i = 1; i < line.stations.length; i++) {
        line.cum.push(line.cum[i - 1] + haversine(line.stations[i - 1], line.stations[i]));
      }
      line.totalKm = line.cum[line.cum.length - 1] || 1;
      var ranges = line.sections && line.sections.length ? line.sections : [{ start: 0, end: line.stations.length - 1 }];
      line.sectionsData = ranges.map(function (sec) {
        var pts = [];
        var cum = [0];
        for (var i = sec.start; i <= sec.end; i++) {
          pts.push(line.pts[i]);
          if (i > sec.start) {
            cum.push(cum[cum.length - 1] + haversine(line.stations[i - 1], line.stations[i]));
          }
        }
        return { start: sec.start, end: sec.end, pts: pts, cum: cum, totalKm: cum[cum.length - 1] || 1 };
      });
    });

    state.allNames = Object.keys(state.stationIndex).sort(function (a, b) {
      return a.localeCompare(b, "ko");
    });

    // '서울역'처럼 관용적으로 쓰는 이름도 같은 역으로 찾는다.
    state.aliasIndex = {};
    state.allNames.forEach(function (name) {
      state.aliasIndex[normName(name)] = state.stationIndex[name];
      state.aliasIndex[normName(name) + "역"] = state.stationIndex[name];
    });

    // 내용 전체를 감싸는 viewBox — 정사각형 1000×1000 안에 여백만 남기지 않는다.
    var minX = Infinity;
    var maxX = -Infinity;
    var minY = Infinity;
    var maxY = -Infinity;
    Object.keys(state.stationIndex).forEach(function (k) {
      var st = state.stationIndex[k];
      minX = Math.min(minX, st.x);
      maxX = Math.max(maxX, st.x);
      minY = Math.min(minY, st.y);
      maxY = Math.max(maxY, st.y);
    });
    var pad = 18;
    state.box = { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 };
    el.metro.setAttribute(
      "viewBox",
      state.box.x.toFixed(1) + " " + state.box.y.toFixed(1) + " " + state.box.w.toFixed(1) + " " + state.box.h.toFixed(1)
    );
    el.metro.setAttribute("preserveAspectRatio", "xMidYMid meet");
  }

  /* ── 지도 그리기 ──────────────────────────────────────── */
  function drawMap() {
    var layerLines = el.lines;
    var layerStations = el.stations;
    layerLines.textContent = "";
    layerStations.textContent = "";

    state.lines.forEach(function (line) {
      line.sectionsData.forEach(function (sec) {
        var d = sec.pts
          .map(function (p, i) {
            return (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1);
          })
          .join(" ");
        var path = svg("path", {
          class: "line-path",
          d: d,
          stroke: line.color,
          "stroke-width": line.no === 2 ? 5 : 4,
          "data-line": line.no,
        });
        layerLines.appendChild(path);
      });
    });

    Object.keys(state.stationIndex).forEach(function (name) {
      var st = state.stationIndex[name];
      var transfer = st.lines.length > 1;
      var c = svg("circle", {
        class: "station" + (transfer ? " station--transfer" : ""),
        cx: st.x.toFixed(1),
        cy: st.y.toFixed(1),
        r: transfer ? 4.2 : 2.4,
        "data-station": name,
      });
      var title = svg("title");
      title.textContent = name + (transfer ? " · " + st.lines.join("·") + "호선 환승" : " · " + st.lines[0] + "호선");
      c.appendChild(title);
      layerStations.appendChild(c);
    });

    // 라벨: 환승역과 각 노선의 종점만 (435개 전부 쓰면 읽을 수 없다)
    el.labels.textContent = "";
    state.lines.forEach(function (line) {
      [line.stations[0], line.stations[line.stations.length - 1]].forEach(function (st, idx) {
        var p = state.project(st.lat, st.lng);
        var t = svg("text", {
          class: "station-label station-label--major",
          x: p.x + (idx === 0 ? -6 : 6),
          y: p.y + (st.lat > 37.55 ? -10 : 16),
          "text-anchor": idx === 0 ? "end" : "start",
        });
        t.textContent = st.name;
        el.labels.appendChild(t);
      });
    });
    Object.keys(state.stationIndex).forEach(function (name) {
      var st = state.stationIndex[name];
      if (st.lines.length < 4) return;
      var t = svg("text", {
        class: "station-label",
        x: st.x + 7,
        y: st.y + 4,
      });
      t.textContent = name;
      el.labels.appendChild(t);
    });

    applyView();
  }

  function markZoom() {
    document.body.classList.toggle("zoomed", state.view.k >= 1.7);
    document.body.classList.toggle("deepzoom", state.view.k >= 3.2);
  }

  function applyView() {
    var v = state.view;
    // 라벨·마커는 화면에서 커지지 않게 역수로 줄인다.
    el.labels.style.setProperty("--label-size", (11 / Math.max(1, v.k)).toFixed(2) + "px");
    el.viewport.setAttribute(
      "transform",
      "translate(" + v.x.toFixed(2) + " " + v.y.toFixed(2) + ") scale(" + v.k.toFixed(3) + ")"
    );
  }

  function zoomAt(factor, cx, cy) {
    var v = state.view;
    var k = clamp(v.k * factor, 0.6, 12);
    var real = k / v.k;
    v.x = cx - (cx - v.x) * real;
    v.y = cy - (cy - v.y) * real;
    v.k = k;
    applyView();
    markZoom();
  }

  function screenToViewBox(clientX, clientY) {
    var rect = el.metro.getBoundingClientRect();
    var box = state.box || { x: 0, y: 0, w: VB, h: VB };
    return {
      x: box.x + ((clientX - rect.left) / rect.width) * box.w,
      y: box.y + ((clientY - rect.top) / rect.height) * box.h,
    };
  }

  function bindPanZoom() {
    var dragging = false;
    var last = null;

    el.metro.addEventListener(
      "wheel",
      function (e) {
        e.preventDefault();
        var p = screenToViewBox(e.clientX, e.clientY);
        zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, p.x, p.y);
      },
      { passive: false }
    );

    el.metro.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".train-dot")) return;
      dragging = true;
      last = { x: e.clientX, y: e.clientY };
      el.metro.setPointerCapture(e.pointerId);
    });

    el.metro.addEventListener("pointermove", function (e) {
      if (!dragging || !last) return;
      var rect = el.metro.getBoundingClientRect();
      var box = state.box || { w: VB, h: VB };
      var dx = ((e.clientX - last.x) / rect.width) * box.w;
      var dy = ((e.clientY - last.y) / rect.height) * box.h;
      state.view.x += dx;
      state.view.y += dy;
      last = { x: e.clientX, y: e.clientY };
      applyView();
    });

    function end(e) {
      dragging = false;
      last = null;
      try {
        el.metro.releasePointerCapture(e.pointerId);
      } catch (err) {
        /* 이미 풀렸으면 무시 */
      }
    }

    el.metro.addEventListener("pointerup", end);
    el.metro.addEventListener("pointercancel", end);
  }

  /* ── 호선 칩 ──────────────────────────────────────────── */
  function renderChips() {
    el.chips.textContent = "";
    state.lines.forEach(function (line) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip";
      btn.dataset.line = line.no;
      btn.setAttribute("aria-pressed", state.visible.has(line.no) ? "true" : "false");
      btn.setAttribute("aria-label", line.name + " 표시 전환");
      var sw = document.createElement("span");
      sw.className = "chip__swatch";
      sw.style.background = line.color;
      var label = document.createElement("span");
      label.textContent = line.no + "호선";
      btn.append(sw, label);
      btn.addEventListener("click", function () {
        if (state.visible.has(line.no)) {
          if (state.visible.size > 1) state.visible.delete(line.no);
        } else {
          state.visible.add(line.no);
        }
        applyLineVisibility();
        renderChips();
      });
      el.chips.appendChild(btn);
    });
  }

  function applyLineVisibility() {
    Array.prototype.forEach.call(el.lines.querySelectorAll(".line-path"), function (p) {
      var no = Number(p.getAttribute("data-line"));
      p.style.opacity = state.visible.has(no) ? "1" : "0.06";
      p.style.strokeWidth = state.visible.has(no) ? (no === 2 ? "5" : "4") : "2";
    });
    Array.prototype.forEach.call(el.stations.querySelectorAll(".station"), function (c) {
      var name = c.getAttribute("data-station");
      var st = state.stationIndex[name];
      var on = st.lines.some(function (no) {
        return state.visible.has(no);
      });
      c.style.opacity = on ? "1" : "0.12";
    });
    Array.prototype.forEach.call(el.trainsLayer.querySelectorAll(".train-dot"), function (g) {
      g.style.display = state.visible.has(Number(g.dataset.line)) ? "" : "none";
    });
  }

  /* ── 열차 ─────────────────────────────────────────────── */
  function makeTrains() {
    var trains = [];
    state.lines.forEach(function (line) {
      line.sectionsData.forEach(function (sec, si) {
        var count = Math.max(2, Math.round((sec.pts.length || 2) / 6));
        for (var i = 0; i < count; i++) {
          trains.push({
            id: "SIM-" + line.no + "-" + si + "-" + i,
            line: line.no,
            section: si,
            phase: i / count,
            dir: i % 2 === 0 ? "상행" : "하행",
            sim: true,
          });
        }
      });
    });
    return trains;
  }

  function pointAtSection(section, km) {
    var d = clamp(km, 0, section.totalKm);
    var i = 1;
    while (i < section.cum.length - 1 && section.cum[i] < d) i++;
    var a = section.pts[i - 1];
    var b = section.pts[i] || a;
    var segLen = section.cum[i] - section.cum[i - 1] || 1;
    var t = (d - section.cum[i - 1]) / segLen;
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      index: section.start + i - 1,
      t: t,
      angle: Math.atan2(b.y - a.y, b.x - a.x),
    };
  }

  function simPosition(train, now) {
    var line = state.lineByNo[train.line];
    if (!line || !line.sectionsData) return null;
    var section = line.sectionsData[train.section || 0];
    if (!section) return null;
    // 구간을 한 왕복 32분으로 두고, 화면 속도는 여행 모드가 따로 준다.
    var cycle = 32 * 60 * 1000;
    var p = ((((now / cycle) + train.phase) % 1) + 1) % 1;
    var forward = p < 0.5;
    var ratio = forward ? p * 2 : (1 - p) * 2;
    var km = ratio * section.totalKm;
    train.dir = forward ? "상행" : "하행";
    return pointAtSection(section, km);
  }

  function renderTrains() {
    var now = Date.now();
    el.trainsLayer.textContent = "";
    state.trains.forEach(function (train) {
      var line = state.lineByNo[train.line];
      if (!line || !state.visible.has(train.line)) return;
      var pos = train.live
        ? train.pos
        : simPosition(train, now);
      if (!pos) return;
      var dotScale = 1 / Math.max(1, state.view.k);
      var g = svg("g", {
        class: "train-dot",
        "data-line": train.line,
        "data-id": train.id,
        transform:
          "translate(" + pos.x.toFixed(1) + " " + pos.y.toFixed(1) + ") scale(" + dotScale.toFixed(3) + ")",
      });
      var halo = svg("circle", {
        class: "halo",
        r: 9,
        style: "color:" + line.color,
      });
      var core = svg("circle", { class: "core", r: 3.1 });
      var title = svg("title");
      title.textContent =
        line.name + " " + (train.no ? train.no + " 열차 · " : "") + (train.dir || "") + (train.status ? " · " + train.status : "");
      g.append(halo, core, title);
      g.addEventListener("click", function () {
        focusTrain(train);
      });
      el.trainsLayer.appendChild(g);
    });
    updateTrainList();
  }

  function focusTrain(train) {
    var line = state.lineByNo[train.line];
    if (!line) return;
    var pos = train.live ? train.pos : simPosition(train, Date.now());
    if (!pos) return;
    state.view.k = clamp(state.view.k * 1.6, 1, 8);
    state.view.x = state.box.x + state.box.w / 2 - pos.x * state.view.k;
    state.view.y = state.box.y + state.box.h / 2 - pos.y * state.view.k;
    applyView();
    markZoom();
    el.hud.textContent = "";
    var chip = document.createElement("span");
    chip.textContent =
      line.name + " · " + (train.station || positionName(line, pos)) + (train.dir ? " · " + train.dir : "");
    el.hud.appendChild(chip);
  }

  function positionName(line, pos) {
    if (!pos) return "";
    var st = line.stations[pos.index];
    return st ? st.name + (pos.t > 0.5 ? " 출발" : " 진입") : "";
  }

  function updateTrainList() {
    var now = Date.now();
    var items = state.trains
      .filter(function (t) {
        return state.liveFilter === "all" || t.line === Number(state.liveFilter);
      })
      .map(function (t) {
        var line = state.lineByNo[t.line];
        var pos = t.live ? t.pos : simPosition(t, now);
        return { t: t, line: line, pos: pos };
      })
      .filter(function (x) {
        return x.line && x.pos;
      })
      .slice(0, 40);

    el.trainCount.textContent = state.trains.filter(function (t) {
      return state.liveFilter === "all" || t.line === Number(state.liveFilter);
    }).length + "대";

    el.trainList.textContent = "";
    items.forEach(function (x) {
      var li = document.createElement("li");
      var sw = document.createElement("span");
      sw.className = "swatch";
      sw.style.background = x.line.color;
      var who = document.createElement("span");
      who.className = "who";
      var b = document.createElement("b");
      b.textContent = x.line.name;
      who.append(b, document.createTextNode(" " + (x.t.no ? x.t.no + " · " : "") + (x.t.dir || "")));
      var where = document.createElement("span");
      where.className = "where";
      where.textContent = x.t.station || positionName(x.line, x.pos);
      li.append(sw, who, where);
      li.addEventListener("click", function () {
        focusTrain(x.t);
      });
      el.trainList.appendChild(li);
    });
  }

  /* ── 경로 탐색 (환승 포함) ────────────────────────────── */
  function buildGraph() {
    var edges = {};
    state.lines.forEach(function (line) {
      line.sectionsData.forEach(function (sec) {
        for (var i = sec.start; i < sec.end; i++) {
          var a = line.stations[i].name;
          var b = line.stations[i + 1].name;
          var km = line.cum[i + 1] - line.cum[i];
          var w = Math.max(0.8, km * 0.5) + MINUTES_PER_SEGMENT * 0.5;
          (edges[a] = edges[a] || []).push({ to: b, line: line.no, km: km, min: w });
          (edges[b] = edges[b] || []).push({ to: a, line: line.no, km: km, min: w });
        }
      });
    });
    state.graph = edges;
    state.transferPenalty = 3.5; // 환승 도보·대기 가정(분)
  }

  function findRoute(from, to) {
    if (!state.graph[from] || !state.graph[to]) return null;
    var dist = {};
    var prev = {};
    var visited = {};
    Object.keys(state.graph).forEach(function (n) {
      dist[n] = Infinity;
    });
    dist[from] = 0;
    var queue = [from];
    while (queue.length) {
      queue.sort(function (a, b) {
        return dist[a] - dist[b];
      });
      var cur = queue.shift();
      if (visited[cur]) continue;
      visited[cur] = true;
      if (cur === to) break;
      (state.graph[cur] || []).forEach(function (edge) {
        var prevEdge = prev[cur];
        var penalty = prevEdge && prevEdge.line !== edge.line ? state.transferPenalty : 0;
        var nd = dist[cur] + edge.min + penalty;
        if (nd < dist[edge.to] - 1e-9) {
          dist[edge.to] = nd;
          prev[edge.to] = { from: cur, line: edge.line, km: edge.km, min: edge.min };
          queue.push(edge.to);
        }
      });
    }
    if (!isFinite(dist[to])) return null;

    var steps = [];
    var node = to;
    while (prev[node]) {
      var e = prev[node];
      steps.unshift({ from: e.from, to: node, line: e.line, km: e.km, min: e.min });
      node = e.from;
    }
    // 같은 노선끼리 묶어 구간으로 만든다.
    var legs = [];
    steps.forEach(function (s) {
      var last = legs[legs.length - 1];
      if (last && last.line === s.line) {
        last.stops.push(s.to);
        last.km += s.km;
        last.min += s.min;
      } else {
        legs.push({ line: s.line, from: s.from, stops: [s.from, s.to], km: s.km, min: s.min });
      }
    });
    var total = legs.reduce(function (sum, l) {
      return sum + l.min;
    }, 0);
    total += Math.max(0, legs.length - 1) * state.transferPenalty;
    return { legs: legs, minutes: total, km: legs.reduce(function (s, l) { return s + l.km; }, 0) };
  }

  function routePoints(route) {
    var pts = [];
    route.legs.forEach(function (leg, li) {
      var line = state.lineByNo[leg.line];
      var idxs = leg.stops.map(function (name) {
        for (var i = 0; i < line.stations.length; i++) if (line.stations[i].name === name) return i;
        return -1;
      });
      var forward = idxs[0] <= idxs[idxs.length - 1];
      var ordered = forward ? idxs : idxs.slice().reverse();
      for (var i = 0; i < ordered.length; i++) {
        var st = line.stations[ordered[i]];
        if (!st) continue;
        var p = state.project(st.lat, st.lng);
        pts.push({ x: p.x, y: p.y, line: line.no, name: st.name, leg: li, idx: ordered[i] });
      }
    });
    return pts;
  }

  /* ── 여행 모드 ────────────────────────────────────────── */
  function startTravel() {
    var fromSt = lookupStation(el.from.value);
    var toSt = lookupStation(el.to.value);
    if (!fromSt || !toSt) {
      el.info.textContent =
        "역 이름을 목록에서 골라 주세요. 지금은 1~9호선 안의 역만 다룹니다. (예: 서울역, 강남, 노원)";
      return;
    }
    var from = fromSt.name;
    var to = toSt.name;
    if (from === to) {
      el.info.textContent = "출발역과 도착역이 같습니다.";
      return;
    }
    var route = findRoute(from, to);
    if (!route) {
      el.info.textContent = "두 역을 잇는 경로를 찾지 못했습니다. 1~9호선 안의 역인지 확인해 주세요.";
      return;
    }
    var pts = routePoints(route);
    // 각 점 사이 누적 거리(화면 좌표) — 애니메이션용
    var cum = [0];
    for (var i = 1; i < pts.length; i++) {
      var dx = pts[i].x - pts[i - 1].x;
      var dy = pts[i].y - pts[i - 1].y;
      cum.push(cum[i - 1] + Math.hypot(dx, dy));
    }
    state.travel = {
      from: from,
      to: to,
      route: route,
      pts: pts,
      cum: cum,
      total: cum[cum.length - 1] || 1,
      t: 0,
      startedAt: performance.now(),
      speed: Number(el.speed.value),
      running: true,
    };
    // 경로선
    el.travelLayer.textContent = "";
    var d = pts
      .map(function (p, i) {
        return (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1);
      })
      .join(" ");
    el.travelLayer.appendChild(svg("path", { class: "route-path", d: d }));

    var marker = svg("g", { class: "travel-train", id: "travel-marker" });
    marker.appendChild(svg("circle", { r: 8, opacity: "0.25" }));
    marker.appendChild(svg("circle", { r: 4.5 }));
    el.travelLayer.appendChild(marker);

    el.stop.disabled = false;
    el.info.textContent = travelSummary(route, pts);
    updateTravel(0);
    el.hud.textContent = "";
    var chip1 = document.createElement("span");
    chip1.textContent = from + " → " + to;
    var chip2 = document.createElement("span");
    chip2.textContent = route.legs.map(function (l) { return l.line + "호선"; }).join(" · ");
    el.hud.append(chip1, chip2);
    tick();
  }

  function travelSummary(route, pts) {
    var legs = route.legs
      .map(function (l) {
        return l.line + "호선 " + (l.stops.length - 1) + "정거장";
      })
      .join(" → ");
    return (
      legs +
      " · 예상 " + Math.round(route.minutes) + "분 · " + route.km.toFixed(1) + "km" +
      (route.legs.length > 1 ? " · 환승 " + (route.legs.length - 1) + "회" : " · 환승 없음")
    );
  }

  function updateTravel(progress) {
    var tr = state.travel;
    if (!tr) return;
    var target = progress * tr.total;
    var i = 1;
    while (i < tr.cum.length - 1 && tr.cum[i] < target) i++;
    var a = tr.pts[i - 1];
    var b = tr.pts[i] || a;
    var segLen = tr.cum[i] - tr.cum[i - 1] || 1;
    var t = (target - tr.cum[i - 1]) / segLen;
    var x = a.x + (b.x - a.x) * t;
    var y = a.y + (b.y - a.y) * t;
    var marker = document.getElementById("travel-marker");
    var ms = 1 / Math.max(1, state.view.k);
    if (marker) {
      marker.setAttribute(
        "transform",
        "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ") scale(" + ms.toFixed(3) + ")"
      );
    }

    if (tr.pov) {
      // 진행 방향이 위로 오도록 지도를 돌린다.
      var angle = Math.atan2(b.y - a.y, b.x - a.x) * (180 / Math.PI) + 90;
      var k = clamp(state.view.k * 1.8, 1.2, 8);
      var cx = state.box.x + state.box.w / 2;
      var cy = state.box.y + state.box.h * 0.56;
      el.viewport.setAttribute(
        "transform",
        "translate(" + cx.toFixed(1) + " " + cy.toFixed(1) + ") rotate(" + (-angle).toFixed(2) + ") scale(" + k.toFixed(3) + ") translate(" + (-x).toFixed(1) + " " + (-y).toFixed(1) + ")"
      );
      el.hud.setAttribute("aria-hidden", "false");
      el.hud.textContent = "";
      var left = Math.max(0, tr.route.minutes * (1 - progress));
      var s1 = document.createElement("span");
      s1.textContent = tr.from + " → " + tr.to;
      var s2 = document.createElement("span");
      s2.textContent = "남은 " + Math.round(left) + "분";
      var s3 = document.createElement("span");
      s3.textContent = b.name || "";
      el.hud.append(s1, s2, s3);
    }
  }

  function tick(ts) {
    var now = typeof ts === "number" ? ts : performance.now();
    state.lastTick = now;

    if (state.travel && state.travel.running) {
      var tr = state.travel;
      var realMinutesPerSecond = (tr.speed / 60) * 1; // 60× → 초당 1분
      var simulated = ((now - tr.startedAt) / 1000) * realMinutesPerSecond;
      var progress = clamp(simulated / Math.max(1, tr.route.minutes), 0, 1);
      tr.t = progress;
      updateTravel(progress);
      if (progress >= 1) {
        tr.running = false;
        el.stop.disabled = true;
        el.info.textContent =
          tr.from + " → " + tr.to + " 도착 · " + Math.round(tr.route.minutes) + "분 · " + tr.route.km.toFixed(1) + "km";
      }
    }

    if (!reduceMotion || !state.lastRender || now - state.lastRender > 900) {
      if (!state.liveMode || now - (state.lastLiveRender || 0) > 900) {
        renderTrains();
        state.lastRender = now;
      }
    }
    state.raf = requestAnimationFrame(tick);
  }

  function stopTravel() {
    if (state.travel) state.travel.running = false;
    el.stop.disabled = true;
    if (state.pov) togglePov(false);
  }

  function togglePov(on) {
    state.pov = typeof on === "boolean" ? on : !state.pov;
    document.body.classList.toggle("pov", state.pov);
    el.pov.setAttribute("aria-pressed", state.pov ? "true" : "false");
    if (state.travel) {
      state.travel.pov = state.pov;
      if (!state.pov) {
        applyView();
      }
    }
  }

  /* ── 실시간 (프록시가 있을 때) ─────────────────────────── */
  function tryLive() {
    var liveRequested = /[?&]live=1/.test(location.search);
    if (!liveRequested) {
      setMode("sim");
      state.trains = makeTrains();
      return;
    }
    fetch("api/subway?lines=1,2,3,4,5,6,7,8,9")
      .then(function (res) {
        if (!res.ok) throw new Error("proxy " + res.status);
        return res.json();
      })
      .then(function (payload) {
        if (!payload || !payload.trains || !payload.trains.length) throw new Error("empty");
        var trains = payload.trains.map(function (t, i) {
          var line = state.lineByNo[Number(t.line)];
          var st = t.station && state.stationIndex[t.station];
          return {
            id: "LIVE-" + t.line + "-" + (t.no || i),
            line: Number(t.line),
            no: t.no,
            dir: Number(t.direction) === 0 ? "상행" : "하행",
            status: t.status,
            station: t.station,
            live: true,
            pos: st ? { x: st.x, y: st.y, index: 0, t: 0.5 } : null,
          };
        });
        state.trains = trains;
        state.liveMode = true;
        setMode("live");
      })
      .catch(function () {
        state.trains = makeTrains();
        setMode("sim", "실시간 프록시 없음 — 시뮬레이션");
      });
  }

  function setMode(mode, text) {
    state.mode = mode;
    el.modePill.dataset.mode = mode;
    el.modeText.textContent = mode === "live" ? "실시간 · 25초 캐시" : text || "시뮬레이션";
    el.hint.textContent =
      mode === "live"
        ? "서울시 실시간 열차 위치정보를 25초 캐시로 받아 표시합니다."
        : "열차 위치는 시뮬레이션입니다. 서울시 API는 HTTP 전용이라 HTTPS 사이트에서 직접 부를 수 없어, 서버리스 프록시를 붙였을 때만 실시간으로 바뀝니다(README 3절).";
  }

  /* ── 공유 링크 ────────────────────────────────────────── */
  function readParams() {
    var q = new URLSearchParams(location.search);
    var from = q.get("from");
    var to = q.get("to");
    var speed = q.get("speed");
    var pov = q.get("pov");
    if (speed) {
      el.speed.value = String(clamp(Number(speed) || 60, 1, 120));
      el.speedLabel.textContent = el.speed.value + "×";
    }
    if (from && to) {
      el.from.value = from;
      el.to.value = to;
      if (pov === "1") togglePov(true);
      startTravel();
    }
  }

  function shareTravel() {
    var from = el.from.value.trim();
    var to = el.to.value.trim();
    if (!from || !to) {
      el.info.textContent = "출발역과 도착역을 먼저 골라 주세요.";
      return;
    }
    var url = new URL(location.href);
    url.searchParams.set("from", from);
    url.searchParams.set("to", to);
    url.searchParams.set("speed", el.speed.value);
    if (state.pov) url.searchParams.set("pov", "1");
    var text = url.toString();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          el.info.textContent = "여정 링크를 복사했습니다 · " + text;
        },
        function () {
          el.info.textContent = text;
        }
      );
    } else {
      el.info.textContent = text;
    }
  }

  /* ── 검색 ─────────────────────────────────────────────── */
  function centerOn(name, k) {
    var st = state.stationIndex[name];
    if (!st || !state.box) return;
    state.view.k = k;
    state.view.x = state.box.x + state.box.w / 2 - st.x * k;
    state.view.y = state.box.y + state.box.h / 2 - st.y * k;
    applyView();
    markZoom();
  }

  function focusStation(name) {
    var st = state.stationIndex[name];
    if (!st) return;
    state.view.k = clamp(state.view.k < 2 ? 3.2 : state.view.k, 1, 8);
    state.view.x = state.box.x + state.box.w / 2 - st.x * state.view.k;
    state.view.y = state.box.y + state.box.h / 2 - st.y * state.view.k;
    applyView();
    markZoom();
    el.hud.textContent = "";
    var chip = document.createElement("span");
    chip.textContent = name + " · " + st.lines.join("·") + "호선";
    el.hud.appendChild(chip);
    var circle = el.stations.querySelector('[data-station="' + CSS.escape(name) + '"]');
    if (circle) {
      circle.setAttribute("r", "6");
      circle.style.stroke = "#40e0d0";
      setTimeout(function () {
        circle.setAttribute("r", st.lines.length > 1 ? "4.2" : "2.4");
        circle.style.stroke = "";
      }, 2200);
    }
  }

  /* ── 시계·야간 안내 ───────────────────────────────────── */
  function startClock() {
    function tickClock() {
      var d = new Date();
      el.clock.textContent = fmtTime(d);
      var h = d.getHours();
      if (h >= 1 && h < 5 && !state.nightNoted) {
        state.nightNoted = true;
        el.info.textContent = "지금은 심야 운행 시간(01~05시)이라 운행 열차가 거의 없습니다. 실시간 모드에서는 빈 목록이 정상입니다.";
      }
    }
    tickClock();
    setInterval(tickClock, 1000);
  }

  /* ── 초기화 ───────────────────────────────────────────── */
  function init() {
    el = {
      metro: document.getElementById("metro"),
      viewport: document.getElementById("viewport"),
      lines: document.getElementById("layer-lines"),
      stations: document.getElementById("layer-stations"),
      labels: document.getElementById("layer-labels"),
      trainsLayer: document.getElementById("layer-trains"),
      travelLayer: document.getElementById("layer-train"),
      chips: document.getElementById("line-chips"),
      hud: document.getElementById("hud"),
      modePill: document.getElementById("mode-pill"),
      modeText: document.getElementById("mode-text"),
      clock: document.getElementById("clock"),
      trainList: document.getElementById("train-list"),
      trainCount: document.getElementById("train-count"),
      liveFilter: document.getElementById("live-filter"),
      hint: document.getElementById("live-hint"),
      from: document.getElementById("from"),
      to: document.getElementById("to"),
      speed: document.getElementById("speed"),
      speedLabel: document.getElementById("speed-label"),
      start: document.getElementById("travel-start"),
      stop: document.getElementById("travel-stop"),
      pov: document.getElementById("travel-pov"),
      swap: document.getElementById("travel-swap"),
      info: document.getElementById("travel-info"),
      share: document.getElementById("travel-share"),
      fit: document.getElementById("fit"),
      zoomIn: document.getElementById("zoom-in"),
      zoomOut: document.getElementById("zoom-out"),
      search: document.getElementById("station-search"),
      stationList: document.getElementById("station-list"),
      statStations: document.getElementById("stat-stations"),
      statLength: document.getElementById("stat-length"),
      note: document.getElementById("map-note"),
    };

    if (!window.SUBWAY_LINES) {
      el.note.textContent = "노선 데이터(assets/lines.js)를 읽지 못했습니다. tools/build_lines.py 를 실행해 주세요.";
      return;
    }

    buildIndex();
    buildGraph();
    state.lines.forEach(function (l) {
      state.visible.add(l.no);
    });

    el.statStations.textContent = SUBWAY_LINES.meta.stationCount;
    el.statLength.textContent = state.lines
      .reduce(function (s, l) {
        return s + l.lengthKm;
      }, 0)
      .toFixed(0);

    drawMap();
    renderChips();
    bindPanZoom();
    startClock();

    // 역 목록 (datalist)
    state.allNames.forEach(function (name) {
      var opt = document.createElement("option");
      opt.value = name;
      el.stationList.appendChild(opt);
    });

    tryLive();

    el.fit.addEventListener("click", function () {
      state.view = { x: 0, y: 0, k: 1 };
      applyView();
      markZoom();
      if (state.pov) togglePov(false);
    });
    el.zoomIn.addEventListener("click", function () {
      var b = state.box;
      zoomAt(1.25, b.x + b.w / 2, b.y + b.h / 2);
    });
    el.zoomOut.addEventListener("click", function () {
      var b = state.box;
      zoomAt(1 / 1.25, b.x + b.w / 2, b.y + b.h / 2);
    });
    el.start.addEventListener("click", startTravel);
    el.stop.addEventListener("click", stopTravel);
    el.pov.addEventListener("click", function () {
      togglePov();
    });
    el.swap.addEventListener("click", function () {
      var a = el.from.value;
      el.from.value = el.to.value;
      el.to.value = a;
    });
    el.speed.addEventListener("input", function () {
      el.speedLabel.textContent = el.speed.value + "×";
      if (state.travel) {
        state.travel.speed = Number(el.speed.value);
        state.travel.startedAt = performance.now() - (state.travel.t * state.travel.route.minutes * 60 * 1000) / Number(el.speed.value);
      }
    });
    el.share.addEventListener("click", shareTravel);
    el.search.addEventListener("change", function () {
      var st = lookupStation(el.search.value);
      if (st) focusStation(st.name);
    });
    el.liveFilter.addEventListener("click", function (e) {
      var btn = e.target.closest("button[data-filter]");
      if (!btn) return;
      state.liveFilter = btn.dataset.filter;
      Array.prototype.forEach.call(el.liveFilter.querySelectorAll("button"), function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      updateTrainList();
    });

    // 처음에는 서울 중심부가 화면을 채우게 한다(수도권 전역은 '전체' 버튼).
    centerOn("시청", 2.9);
    readParams();
    state.raf = requestAnimationFrame(tick);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();

/* Kit Hoxydre : comportements des composants. Aucun suivi, aucun appel externe. Sans ce fichier,
   le site reste lisible (menu déplié, une photo, formulaire en une page). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (tag, props = {}, ...children) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children);
    return node;
  };
  const icon = (d) => {
    const box = document.createElement("span");
    box.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    return box.firstChild;
  };
  const iconButton = (label, d) => {
    const b = el("button", { type: "button" }, icon(d));
    b.setAttribute("aria-label", label);
    return b;
  };
  const arrows = (before, after) => {
    const list = [iconButton(before, "M15 5l-7 7 7 7"), iconButton(after, "M9 5l7 7-7 7")];
    return { box: el("div", { className: "fleches" }, ...list), list };
  };
  const closeButton = () => {
    const b = iconButton("Fermer", "M5 5l14 14M19 5L5 19");
    b.className = "fermer";
    return b;
  };

  /* Menu replié sur téléphone */
  const header = $(".site-header");
  const nav = header && $("nav", header);
  /* Rubriques de la carte : collées juste sous l'en-tête, quelle que soit sa hauteur */
  if (header && $(".carte-nav")) {
    const fit = () => document.documentElement.style.setProperty("--sous-menu", `${header.offsetHeight - 1}px`);
    new ResizeObserver(fit).observe(header); // il change de hauteur quand le menu se replie
  }
  if (nav) {
    const b = el("button", { type: "button", className: "menu-bouton", textContent: "Menu" });
    const open = (on) => {
      header.classList.toggle("ouvert", on);
      b.setAttribute("aria-expanded", String(on));
    };
    b.onclick = () => open(!header.classList.contains("ouvert"));
    nav.before(b);
    nav.addEventListener("click", (e) => e.target.closest("a") && open(false));
    header.classList.add("replie");
    open(false);
  }

  /* Ouverture du site (.lever, écrite dans la page) : la marque se forme, rejoint sa vraie place dans
     l'en-tête pendant que la page se découvre. Un geste du visiteur la termine. Sans ce script, la
     feuille de style la joue et la retire seule. */
  const rise = $(".lever");
  if (rise && getComputedStyle(rise).display !== "none") {
    const root = document.documentElement, name = $("p", rise);
    const home = [$(".site-header .brand"), $("main .logo")].find((x) => x && x.offsetWidth);
    const moves = () => rise.getAnimations({ subtree: true });
    let over = false;
    const end = () => {
      if (over) return;
      over = true;
      rise.remove();
      root.classList.remove("lever-en-cours");
    };
    root.classList.add("lever-en-cours"); // les arrivées de la page attendent d'être visibles
    const go = async () => {
      const last = moves().reduce((n, a) => Math.max(n, a.effect.getComputedTiming().endTime), 0);
      setTimeout(() => {
        root.classList.remove("lever-en-cours");
        if (over || !home) return;
        const from = name.firstElementChild.getBoundingClientRect(), to = home.getBoundingClientRect();
        const size = Math.min(to.height / from.height, to.width / from.width) || 1;
        name.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.8 }, {
          transform: `translate(${to.left + to.width / 2 - from.left - from.width / 2}px, ${to.top + to.height / 2 - from.top - from.height / 2}px) scale(${size})`, opacity: 0,
        }], { duration: 760, easing: "cubic-bezier(.65,0,.2,1)", fill: "both" });
      }, 1150);
      setTimeout(end, Math.max(last, 1950) + 40);
    };
    go();
    ["pointerdown", "keydown", "wheel", "touchstart"].forEach((e) => addEventListener(e, end, { once: true, passive: true }));
  }

  /* Nappes dessinées qui montent, couvrent l'écran et laissent la page suivante (data-passe) */
  const SHAPES = {
    collines: [
      "M0 150C120 60 240 40 380 110S640 220 760 130 920 30 1000 70",
      "M0 90C140 170 260 190 400 120S620 20 760 70 900 180 1000 150",
      "M0 170C160 80 300 90 440 150S720 200 840 120 960 90 1000 110",
    ],
    toits: [
      "M0 150L70 90 140 150V120H230V170L310 80 390 170V110H470V60H500V110H560V160L640 100 720 160V90H820V150L900 70 980 150H1000",
      "M0 110H90V60L160 20 230 60V140H330V90H440V150L520 80 600 150V50H680V130H780L850 60 920 130V100H1000",
      "M0 160L90 100 180 160H260V120H360V170L450 110 540 170H620V130H730V160L810 100 890 160H1000",
    ],
  };

  /* D'une page à l'autre, la photo touchée devient la photo de la page ouverte. */
  if (!calm && "onpagereveal" in window) {
    const file = (img) => (img.currentSrc || img.src).split("/").pop();
    const shown = (img) => { const b = img.getBoundingClientRect(); return b.width > 80 && b.top < innerHeight && b.bottom > 0; };
    let touched = null, point = "", word = null, band = null;
    const same = (t) => t.normalize("NFD").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
    const said = (x) => same(x.getAttribute("aria-label") || x.textContent);
    addEventListener("click", (e) => {
      const link = e.target.closest?.("a[href]");
      touched = link?.querySelector("img") || null;
      word = link && ($(".gm-mot, h2, h3, h4", link) || link);
      band = link && link.getBoundingClientRect();
      point = e.clientX || e.clientY ? `${e.clientX}px ${e.clientY}px` : ""; // au clavier : le centre
    }, true);
    const follow = (img, move, name = "photo-suivie") => {
      img.style.viewTransitionName = name;
      move.finished.catch(() => {}).then(() => (img.style.viewTransitionName = ""));
    };
    addEventListener("pageswap", (e) => {
      try {
        sessionStorage.removeItem("photo-suivie");
        sessionStorage.setItem("passage", point);
        sessionStorage.removeItem("passage-mot");
        if (e.viewTransition && word && document.documentElement.dataset.passe === "mot") {
          sessionStorage.setItem("passage-mot", [said(word), Math.max(0, band.top), Math.max(0, innerHeight - band.bottom)].join("|"));
          follow(word, e.viewTransition, "mot-suivi");
        }
        if (!e.viewTransition || !touched || !shown(touched)) return;
        sessionStorage.setItem("photo-suivie", file(touched));
      } catch { return; /* stockage bloqué */ }
      follow(touched, e.viewTransition);
    });
    addEventListener("pagereveal", (e) => {
      const root = document.documentElement, kind = root.dataset.passe;
      if (kind && e.viewTransition) {
        // retour en arrière : un simple fondu ; en avant, la page s'ouvre depuis le lien touché
        if (window.navigation?.activation?.navigationType === "traverse") {
          delete root.dataset.passe;
          e.viewTransition.finished.catch(() => {}).then(() => (root.dataset.passe = kind));
        }
        let at = [];
        try { at = (sessionStorage.getItem("passage") || "").split(" "); } catch { /* bloqué */ }
        if (at.length === 2) ["--px", "--py"].forEach((v, i) => root.style.setProperty(v, at[i]));
        if (root.dataset.passe === "mot") {
          let [text, up, down] = ["", 0, 0];
          try { [text, up, down] = (sessionStorage.getItem("passage-mot") || "|0|0").split("|"); } catch { /* bloqué */ }
          root.style.setProperty("--pm", `${up}px 0 ${down}px`);
          const goal = $("main h1");
          // le titre reprend le mot touché : l'un devient l'autre ; sinon la page s'ouvre depuis sa ligne
          if (goal && text && shown(goal) && (said(goal).includes(text) || text.includes(said(goal)))) follow(goal, e.viewTransition, "mot-suivi");
        }
        const shape = SHAPES[root.dataset.passe];
        if (shape) {
          const layers = [1, 2, 3].map((n) => {
            const layer = el("div", { className: `nappe nappe-${n}` });
            layer.setAttribute("aria-hidden", "true");
            layer.innerHTML = `<svg viewBox="0 0 1000 1300" preserveAspectRatio="none"><path d="${shape[n - 1]}V${1300 - n * 20}C800 1300 620 ${1200 + n * 10} 440 1240S140 1300 0 ${1300 - n * 25}Z"/></svg>`;
            return layer;
          });
          document.body.append(...layers);
          e.viewTransition.finished.catch(() => {}).then(() => layers.forEach((x) => x.remove()));
        }
      }
      let wanted = null;
      try { wanted = sessionStorage.getItem("photo-suivie"); sessionStorage.removeItem("photo-suivie"); } catch { /* bloqué */ }
      const img = wanted && e.viewTransition && $$("main img").find((x) => file(x) === wanted && shown(x));
      if (img) follow(img, e.viewTransition);
    });
  }

  /* Petits messages : ils s'empilent, se déplient au survol et partent seuls. Ce qu'ils disent est
     toujours écrit ailleurs dans la page. */
  const tray = el("div", { className: "annonces" });
  tray.setAttribute("role", "status");
  document.body.append(tray);
  const announce = (said, more = "") => {
    const card = el("div", { className: "annonce" }, icon("M5 12.5l4.5 4.5L19 7.5"), el("p", {}, el("strong", { textContent: said }), more && el("span", { textContent: more })));
    tray.append(card);
    [...tray.children].slice(0, -3).forEach((x) => x.remove());
    const rank = () => [...tray.children].reverse().forEach((x, i) => x.style.setProperty("--rang", i));
    rank();
    if (!calm) card.animate([{ opacity: 0, translate: "0 1.5rem" }, { opacity: 1, translate: "0 0" }], { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" });
    const leave = async () => {
      if (tray.matches(":hover")) return setTimeout(leave, 1500);
      if (!calm) await card.animate([{ opacity: 1 }, { opacity: 0, translate: "0 .75rem" }], { duration: 220, fill: "forwards" }).finished.catch(() => {});
      card.remove();
      rank();
    };
    setTimeout(leave, 5000);
  };

  /* Copier une information : l'icône devient une coche */
  if (navigator.clipboard) $$("[data-copie]").forEach((x) => {
    const said = x.textContent.trim(), what = x.dataset.copie;
    const b = iconButton(`Copier : ${said}`, "M9 9h10v10H9zM5 15V5h10");
    b.className = "copier";
    const done = icon("M5 12.5l4.5 4.5L19 7.5");
    b.append(done);
    let back = 0;
    b.onclick = async () => {
      try { await navigator.clipboard.writeText(said); } catch { return announce("La copie n'a pas marché", said); }
      b.classList.add("fait");
      announce(`${what} est copiée`, said);
      clearTimeout(back);
      back = setTimeout(() => b.classList.remove("fait"), 2200);
    };
    x.append(" ", b);
  });

  /* Champ refusé : il fait non de la tête, une fois, et le dit aux lecteurs d'écran */
  const refuse = (field) => {
    const box = field.closest("label, .choix") || field;
    field.setAttribute("aria-invalid", "true");
    box.classList.add("refuse");
    if (!calm) box.animate([0, -9, 8, -6, 4, 0].map((x) => ({ translate: `${x}px 0` })), { duration: 380, easing: "ease-out" });
    const calmDown = () => { field.removeAttribute("aria-invalid"); box.classList.remove("refuse"); };
    ["input", "change"].forEach((e) => field.addEventListener(e, calmDown, { once: true }));
  };
  $$("form").forEach((form) => form.addEventListener("invalid", (e) => {
    if (e.target === $("input:invalid, select:invalid, textarea:invalid", form)) refuse(e.target);
  }, true));

  /* Un montant qui change roule comme un compteur ; le vrai texte reste lisible par tous */
  const roll = (x, said) => {
    const old = x.dataset.dit;
    if (old === said) return;
    x.dataset.dit = said;
    if (calm || !old) { x.textContent = said; return; }
    const show = el("span", { className: "roule" }), was = [...old].reverse();
    show.setAttribute("aria-hidden", "true");
    show.append(...[...said].map((c, i) => {
      const before = was[said.length - 1 - i];
      if (!/\d/.test(c) || !/\d/.test(before || "") || c === before) return c;
      const up = c > before, col = el("span", {}, el("span", { textContent: up ? before : c }), el("span", { textContent: up ? c : before }));
      col.firstChild.parentNode.className = "chiffre";
      const move = [{ transform: "translateY(0)" }, { transform: "translateY(-50%)" }];
      col.animate(up ? move : move.reverse(), { duration: 420, delay: (said.length - i) * 25, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });
      return el("span", { className: "fente" }, col);
    }));
    x.replaceChildren(el("span", { className: "biblio-lu", textContent: said }), show);
  };

  /* Tirer une ligne vers la gauche la retire ; elle résiste, puis cède. Le bouton « moins » fait pareil. */
  const swipe = (row, gone) => {
    let from = null, x = 0;
    const move = (e) => {
      if (from === null) return;
      const pull = Math.min(0, e.clientX - from);
      x = pull < -90 ? -90 + (pull + 90) * 0.35 : pull;
      row.style.translate = `${x}px 0`;
      row.classList.toggle("cede", x <= -90);
    };
    const drop = () => {
      if (from === null) return;
      from = null;
      const out = x <= -90;
      const slide = row.animate([{ translate: `${x}px 0`, opacity: 1 }, out ? { translate: "-100% 0", opacity: 0 } : { translate: "0 0", opacity: 1 }], { duration: calm ? 0 : 260, easing: "cubic-bezier(.2,.8,.2,1)" });
      slide.finished.catch(() => {}).then(() => { row.style.translate = ""; row.classList.remove("cede"); if (out) gone(); });
    };
    row.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      from = e.clientX; x = 0;
      row.setPointerCapture(e.pointerId);
    });
    row.addEventListener("pointermove", move);
    ["pointerup", "pointercancel"].forEach((e) => row.addEventListener(e, drop));
  };

  /* Lumière qui suit la souris de tuile en tuile */
  $$("[data-lueur]").forEach((box) => box.addEventListener("pointermove", (e) => {
    [...box.children].forEach((x) => {
      const b = x.getBoundingClientRect();
      x.style.setProperty("--lx", `${e.clientX - b.left}px`);
      x.style.setProperty("--ly", `${e.clientY - b.top}px`);
    });
  }));

  /* Éclat qui traverse le logo */
  $$(".reflet").forEach((box) => {
    const img = $("img", box);
    if (!img) return;
    box.style.setProperty("--masque", `url("${img.src}")`);
    box.classList.add("pret");
  });

  /* Scène d'ouverture « à nettoyer » : <section class="scene" data-scene="essuie">. Le visiteur
     fait le travail du métier : il essuie la vitre, et chaque lieu nettoyé dit son nom et mène à sa
     page. Une consigne l'explique ; sans geste, la raclette passe seule. */
  $$('.scene[data-scene="essuie"]').forEach((scene) => {
    const places = $$(".lieux > li", scene);
    if (!places.length || calm) return;
    const canvas = el("canvas");
    const g = canvas.getContext("2d", { willReadFrequently: true });
    const touch = matchMedia("(pointer: coarse)").matches;
    const hint = el("p", { className: "consigne" });
    const tool = el("span", { className: "raclette" });
    const next = el("button", { type: "button", className: "suivant", textContent: "Nettoyer le lieu suivant" });
    [canvas, tool].forEach((x) => x.setAttribute("aria-hidden", "true"));
    hint.setAttribute("role", "status");
    scene.classList.add("vivante");
    scene.append(canvas, hint, tool, next);
    let current = 0, run = 0, last = null, clean = true, idle = 0, moves = 0, width = 0;
    const photo = () => $("img", places[current]);
    const size = () => Math.max(90, canvas.width * (touch ? 0.3 : 0.15));
    const mist = () => {
      const img = photo();
      const w = (canvas.width = width = scene.clientWidth), h = (canvas.height = scene.clientHeight);
      const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      const small = el("canvas", { width: Math.ceil(w / 22), height: Math.ceil(h / 22) });
      small.getContext("2d").drawImage(img, (w - iw) / 44, (h - ih) / 44, iw / 22, ih / 22);
      g.globalCompositeOperation = "source-over";
      g.imageSmoothingQuality = "high";
      g.drawImage(small, 0, 0, w, h);
      g.fillStyle = "rgba(232,238,238,.62)";
      g.fillRect(0, 0, w, h);
      /* gouttes : on reconnaît une vitre, pas une photo floue */
      for (let i = 0; i < w * h / 5200; i++) {
        const x = Math.random() * w, y = Math.random() * h, r = 0.8 + Math.random() ** 3 * 5;
        g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.4})`;
        g.beginPath();
        g.ellipse(x, y, r, r * 1.25, 0, 0, 7);
        g.fill();
        g.fillStyle = "rgba(20,34,38,.16)";
        g.fillRect(x - r * 0.4, y + r * 0.8, r * 0.8, r * 0.4);
      }
      g.globalCompositeOperation = "destination-out";
      g.lineCap = "butt";
    };
    const stroke = (x, y, wide) => {
      const [a, b] = last || [x - 1, y];
      for (const [k, alpha] of [[1, 0.35], [0.9, 1]]) {
        g.globalAlpha = alpha;
        g.lineWidth = wide * k;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(x, y);
        g.stroke();
      }
      g.globalAlpha = 1;
      last = [x, y];
    };
    const wiped = () => {
      try { g.getImageData(0, 0, 1, 1); } catch { return 0; } /* page ouverte depuis un dossier */
      let seen = 0, open = 0;
      /* le panneau cache une partie de la vitre : compter seulement ce que le visiteur peut essuyer */
      const box = scene.getBoundingClientRect(), panel = $(".enseigne-scene", scene)?.getBoundingClientRect();
      for (let y = 0.1; y < 1; y += 0.16)
        for (let x = 0.05; x < 1; x += 0.09) {
          const px = canvas.width * x, py = canvas.height * y, cx = box.left + px, cy = box.top + py;
          if (panel && cx > panel.left && cx < panel.right && cy > panel.top && cy < panel.bottom) continue;
          seen++;
          if (g.getImageData(px, py, 1, 1).data[3] < 40) open++;
        }
      return seen ? open / seen : 0;
    };
    const done = () => {
      clean = true;
      run++;
      clearTimeout(idle);
      g.clearRect(0, 0, canvas.width, canvas.height);
      scene.classList.add("propre");
      hint.textContent = "";
    };
    const squeegee = (ms) => {
      const mine = ++run, w = canvas.width, h = canvas.height, rows = 3, band = h / rows;
      let start = 0, row = -1;
      const frame = (t) => {
        if (mine !== run) return;
        start ||= t;
        const k = Math.min((t - start) / ms, 0.9999), r = Math.floor(k * rows), u = k * rows - r;
        if (r !== row) { row = r; last = null; }
        const x = r % 2 ? w * 1.1 - u * w * 1.2 : u * w * 1.2 - w * 0.1;
        stroke(x, band * (r + 0.5), band * 1.25);
        tool.style.transform = `translate(${x}px, ${band * (r + 0.5)}px)`;
        if (k < 0.9999) requestAnimationFrame(frame);
        else done();
      };
      scene.classList.add("geste");
      requestAnimationFrame(frame);
    };
    const show = async (n) => {
      current = n % places.length;
      const mine = ++run, img = photo();
      await img.decode().catch(() => {});
      if (mine !== run || !img.naturalWidth) return;
      places.forEach((p, i) => p.classList.toggle("ici", i === current));
      scene.classList.remove("propre", "geste");
      mist();
      clean = false;
      moves = 0;
      last = null;
      hint.textContent = touch ? "Passez le doigt pour nettoyer la vitre" : "Passez la souris pour nettoyer la vitre";
      clearTimeout(idle);
      idle = setTimeout(() => !clean && squeegee(2200), 6500);
    };
    scene.addEventListener("pointermove", (e) => {
      const r = scene.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (clean) return;
      scene.classList.add("geste");
      tool.style.transform = `translate(${x}px, ${y}px)`;
      run++;
      stroke(x, y, size());
      clearTimeout(idle);
      idle = setTimeout(() => !clean && squeegee(1500), 2600);
      if (++moves % 12 === 0 && wiped() > 0.55) squeegee(900);
    }, { passive: true });
    scene.addEventListener("pointerleave", () => (last = null));
    next.onclick = () => show(current + 1);
    if (places.length < 2) next.remove();
    addEventListener("resize", () => {
      if (scene.clientWidth === width) return;
      if (clean) { canvas.width = width = scene.clientWidth; canvas.height = scene.clientHeight; }
      else show(current);
    });
    show(0);
  });

  /* Photos du premier écran. data-essuie : la photo arrive embuée, un coup de raclette la découvre,
     et le visiteur peut l'essuyer lui-même. Une photo remplace l'autre par le même geste. */
  $$(".vue").forEach((box) => {
    const photos = $$("img", box);
    if (!photos.length) return;
    const wipes = box.hasAttribute("data-essuie") && !calm;
    const canvas = el("canvas");
    const g = canvas.getContext("2d");
    let current = 0, run = 0, last = null, width = 0;
    if (wipes) {
      canvas.setAttribute("aria-hidden", "true");
      photos.at(-1).after(canvas);
    }
    const mist = () => {
      const img = photos[current];
      const w = (canvas.width = width = box.clientWidth), h = (canvas.height = box.clientHeight);
      const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const [px, py] = getComputedStyle(img).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
      const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      const small = el("canvas", { width: Math.ceil(w / 14), height: Math.ceil(h / 14) });
      small.getContext("2d").drawImage(img, ((w - iw) * px) / 14, ((h - ih) * py) / 14, iw / 14, ih / 14);
      g.globalCompositeOperation = "source-over";
      g.imageSmoothingQuality = "high";
      g.drawImage(small, 0, 0, w, h);
      g.fillStyle = "rgba(246,250,248,.55)";
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "destination-out";
      g.lineCap = "round";
    };
    const stroke = (x, y, size) => {
      const [a, b] = last || [x, y];
      for (const [k, alpha] of [[1, 0.25], [0.82, 0.5], [0.64, 1]]) {
        g.globalAlpha = alpha;
        g.lineWidth = size * k;
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(x + 0.1, y);
        g.stroke();
      }
      g.globalAlpha = 1;
      last = [x, y];
    };
    const squeegee = () => {
      const mine = ++run, w = canvas.width, h = canvas.height, size = h * 0.84;
      let start = 0, back = false;
      last = null;
      const frame = (t) => {
        if (mine !== run) return;
        start ||= t;
        const k = Math.min((t - start) / 2400, 1), second = k >= 0.5, u = second ? k * 2 - 1 : k * 2;
        const ease = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) ** 2, x = -size + ease * (w + 2 * size);
        if (second && !back) { back = true; last = null; }
        stroke(second ? w - x : x, h * (second ? 0.74 : 0.27) + Math.sin(ease * 5) * h * 0.05, size);
        if (k < 1) requestAnimationFrame(frame);
        else { last = null; g.clearRect(0, 0, w, h); }
      };
      requestAnimationFrame(frame);
    };
    const show = async (n, delay = 350) => {
      current = (n + photos.length) % photos.length;
      const mine = ++run, img = photos[current];
      await img.decode().catch(() => {});
      if (mine !== run) return;
      if (wipes && img.naturalWidth) mist();
      photos.forEach((p, i) => {
        p.classList.toggle("vu", i === current);
        p.classList.toggle("passe", i !== current);
      });
      if (wipes) setTimeout(() => mine === run && squeegee(), delay);
    };
    if (photos.length > 1) {
      const { box: nodes, list } = arrows("Photo précédente", "Photo suivante");
      const timer = calm ? 0 : setInterval(() => {
        if (document.hidden) return;
        show(current + 1);
        if (current === 0) clearInterval(timer); // un seul tour, puis plus rien ne bouge seul
      }, 7500);
      list.forEach((b, i) => (b.onclick = () => { clearInterval(timer); show(current + (i ? 1 : -1)); }));
      box.append(nodes);
    }
    if (wipes) {
      canvas.addEventListener("pointermove", (e) => {
        const r = canvas.getBoundingClientRect();
        stroke(e.clientX - r.left, e.clientY - r.top, Math.max(80, canvas.width * 0.14));
      });
      canvas.addEventListener("pointerleave", () => (last = null));
      addEventListener("resize", () => width && box.clientWidth !== width && show(current));
      show(0, 800);
    }
  });

  /* Avant / après : un curseur natif (souris, doigt, clavier). Sans script : les deux photos côte à côte. */
  $$(".avant-apres").forEach((box) => {
    if ($$("figure", box).length !== 2) return;
    const range = el("input", { type: "range", min: 0, max: 100, value: 50 });
    range.setAttribute("aria-label", "Comparer avant et après");
    const handle = el("span", { className: "poignee" }, icon("M9 7l-5 5 5 5M15 7l5 5-5 5"));
    handle.setAttribute("aria-hidden", "true");
    range.addEventListener("input", () => box.style.setProperty("--p", `${range.value}%`));
    box.append(range, handle);
    box.classList.add("pret");
  });

  /* Effet « mots » : la phrase s'allume au défilement (style.css) ; le texte reste une vraie phrase */
  $$('[data-effet="mots"] h2').forEach((h) => {
    const words = h.textContent.trim().split(/\s+/);
    h.replaceChildren(...words.flatMap((w, i) => {
      const span = el("span", { className: "mot", textContent: w });
      span.style.setProperty("--k", (i / Math.max(words.length - 1, 1)).toFixed(3));
      return i ? [" ", span] : [span];
    }));
  });

  /* Effet « fluide » : un seul repère glisse de ligne en ligne, à la souris comme au clavier */
  $$('[data-effet="fluide"] :is(.rows, .questions, .tableau)').forEach((list) => {
    const rows = $$(":scope > li, :scope > details, tbody tr", list);
    list.classList.add("fluide");
    const at = (e) => {
      const row = rows.find((r) => r.contains(e.target));
      if (!row) return;
      const top = row.getBoundingClientRect().top - list.getBoundingClientRect().top - list.clientTop;
      list.style.setProperty("--y", `${top}px`);
      list.style.setProperty("--h", `${row.offsetHeight}px`);
      if (!list.classList.contains("actif")) {
        list.classList.remove("suit"); /* première apparition : sur place, sans traverser la liste */
        list.offsetHeight;
        list.classList.add("actif");
      } else list.classList.add("suit");
    };
    const off = () => list.classList.remove("actif");
    list.addEventListener("pointerover", (e) => e.pointerType === "mouse" && at(e));
    list.addEventListener("pointerleave", off);
    list.addEventListener("focusin", at);
    list.addEventListener("focusout", off);
  });

  /* Filtres par type de client, tirés de data-pour="Bureaux, Commerce" */
  const filterBar = (items, done) => {
    const names = (i) => (i.dataset.pour || "").split(",").map((x) => x.trim()).filter(Boolean);
    const groups = [...new Set(items.flatMap(names))];
    const filters = el("div", { className: "filtres" });
    if (groups.length < 2) return filters;
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "Vous êtes");
    ["Tout voir", ...groups].forEach((name, n) => {
      const b = el("button", { type: "button", textContent: name });
      b.setAttribute("aria-pressed", String(!n));
      b.onclick = () => {
        $$("button", filters).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        items.forEach((i) => (i.hidden = n > 0 && !names(i).includes(name)));
        done(!n);
      };
      filters.append(b);
    });
    return filters;
  };

  /* Mur d'offres filtrable */
  $$(".mur").forEach((wall) => {
    const bar = filterBar($$(":scope > li", wall), (all) => wall.classList.toggle("filtre", !all));
    if (bar.children.length) wall.before(el("div", { className: "rail-tete" }, bar));
  });

  /* Un plat se regarde : au survol, sa photo prend la colonne de gauche ; au toucher, il s'ouvre en
     grand avec son histoire, et on passe au suivant. */
  const speak = (word, lang) => {
    const b = el("button", { type: "button", className: "ecouter", textContent: "Écouter" });
    const voice = () => speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang));
    const ready = () => (b.hidden = !voice());
    b.setAttribute("aria-label", `Écouter : ${word}`);
    b.onclick = () => {
      const said = new SpeechSynthesisUtterance(word);
      Object.assign(said, { voice: voice(), lang: voice().lang, rate: 0.85 });
      speechSynthesis.cancel();
      speechSynthesis.speak(said);
    };
    ready();
    speechSynthesis.addEventListener?.("voiceschanged", ready);
    return b;
  };
  const dishSheets = (menu, dishes, extra = () => "") => {
    const photo = (d) => $("figure img", d);
    $$(".rubrique", menu).forEach((group) => {
      const shown = $$(".plats > li", group).filter(photo);
      if (shown.filter((d) => !d.classList.contains("vedette")).length < 2) return;
      const stage = el("div", { className: "plat-vue" });
      stage.setAttribute("aria-hidden", "true");
      const show = (d) => {
        if (stage.dataset.plat === $(".nom", d).textContent) return;
        stage.dataset.plat = $(".nom", d).textContent;
        const img = el("img", { src: photo(d).currentSrc || photo(d).src, alt: "" });
        const old = [...stage.children];
        stage.append(img);
        if (calm) return old.forEach((x) => x.remove());
        img.animate([{ opacity: 0, transform: "scale(1.12)" }, { opacity: 1, transform: "none" }], { duration: 520, easing: "cubic-bezier(.2,.7,.2,1)" })
          .finished.then(() => old.forEach((x) => x.remove()), () => {});
      };
      $(".tete", group).append(stage);
      group.classList.add("vivante");
      show(shown.find((d) => !d.classList.contains("vedette")));
      shown.forEach((d) => ["pointerenter", "focusin"].forEach((e) => d.addEventListener(e, () => show(d))));
    });

    const rich = dishes.filter((d) => photo(d) || $("div > p:not(.plat):not(.vo)", d));
    if (!rich.length) return;
    const view = el("div", { className: "plat-image" }), words = el("div", { className: "texte" });
    const close = closeButton();
    const { box, list: [before, after] } = arrows("Plat précédent", "Plat suivant");
    const sheet = el("dialog", { className: "fiche plat-fiche" }, close, view, el("div", { className: "cote" }, words, box));
    document.body.append(sheet);
    let at = 0;
    const fill = (d) => {
      at = rich.indexOf(d);
      const name = $(".nom", d).textContent, own = $(".vo", d), img = photo(d);
      view.classList.toggle("sans-photo", !img);
      view.replaceChildren(img ? el("img", { src: img.currentSrc || img.src, alt: img.alt }) : el("span", { textContent: own?.textContent || name }));
      sheet.classList.toggle("bref", !$("div > p:not(.plat):not(.vo)", d));
      if (!img) view.firstChild.setAttribute("aria-hidden", "true");
      sheet.setAttribute("aria-label", name);
      const foreign = own && el("div", { className: "mot" }, own.cloneNode(true));
      if (foreign && own.lang && "speechSynthesis" in window) foreign.append(speak(own.textContent, own.lang));
      const cost = $(".prix", d);
      words.replaceChildren(...[
        el("h2", { textContent: name }), foreign,
        ...$$("div > p:not(.plat):not(.vo), .signes", d).map((x) => x.cloneNode(true)),
        el("p", { className: "bas" }, cost ? cost.cloneNode(true) : "", extra(d)),
      ].filter(Boolean));
    };
    // La photo est prête avant que la fiche ne s'ouvre : rien n'apparaît en deux temps.
    const ready = (img) => img && Promise.race([img.decode().catch(() => {}), new Promise((ok) => setTimeout(ok, 300))]);
    const seen = () => rich.filter((d) => !d.hidden || d === rich[at]);
    const beside = (way) => { const list = seen(); return list[(list.indexOf(rich[at]) + way + list.length) % list.length]; };
    const ease = "cubic-bezier(.2,.8,.2,1)";
    let leaving = null, turn = 0;
    const open = async (d) => {
      if (sheet.open && !leaving) return;
      leaving?.cancel();
      const mine = ++turn;
      fill(d);
      await ready($("img", view));
      if (mine !== turn) return;
      if (!sheet.open) sheet.showModal();
      [-1, 1].forEach((way) => { const next = photo(beside(way)); if (next) new Image().src = next.currentSrc || next.src; });
      if (calm) return;
      // La fiche grandit depuis le plat touché, opaque tout de suite : la page ne se voit pas à travers.
      const from = d.getBoundingClientRect(), to = sheet.getBoundingClientRect();
      sheet.style.transformOrigin = `${from.left + from.width / 2 - to.left}px ${from.top + from.height / 2 - to.top}px`;
      sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 60 });
      sheet.animate([{ transform: "scale(.86)" }, { transform: "none" }], { duration: 420, easing: ease });
      sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, pseudoElement: "::backdrop" });
      view.firstChild.animate([{ transform: "scale(1.14)" }, { transform: "none" }], { duration: 900, easing: ease });
      [...words.children].forEach((x, i) => x.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }],
        { duration: 420, delay: 120 + i * 55, easing: ease, fill: "backwards" }));
    };
    const shut = () => {
      if (calm || leaving) return leaving || sheet.close();
      sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, pseudoElement: "::backdrop", fill: "forwards" }).finished
        .then((a) => a.cancel(), () => {});
      leaving = sheet.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.95)" }], { duration: 170, easing: "ease-in", fill: "forwards" });
      leaving.finished.then((a) => { sheet.close(); a.cancel(); }, () => {}).finally(() => (leaving = null));
    };
    const step = async (way) => {
      const mine = ++turn;
      fill(beside(way));
      await ready($("img", view));
      if (mine === turn && !calm) view.firstChild.animate([{ opacity: 0, transform: `translateX(${way * 8}%)` }, { opacity: 1, transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.7,.2,1)" });
    };
    before.onclick = () => step(-1);
    after.onclick = () => step(1);
    box.hidden = rich.length < 2;
    close.onclick = shut;
    sheet.addEventListener("click", (e) => e.target === sheet && shut());
    sheet.addEventListener("cancel", (e) => { e.preventDefault(); shut(); });
    sheet.addEventListener("keydown", (e) => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (way) { e.preventDefault(); step(way); }
    });
    rich.forEach((d) => {
      const name = $(".nom", d);
      const b = el("button", { type: "button", className: "ouvre", textContent: name.textContent });
      b.setAttribute("aria-haspopup", "dialog");
      b.onclick = () => open(d);
      name.replaceChildren(b);
      d.classList.add("ouvrable");
    });
  };

  /* Carte : filtres tirés des signes, et « Votre choix ». Le visiteur prépare sa table, voit le total
     et appelle avec sa liste. Rien n'est commandé ni envoyé. */
  $$(".carte").forEach((menu) => {
    const dishes = $$(".plats > li", menu);
    const groups = $$(".rubrique", menu);
    const tools = el("div", { className: "carte-outils" });
    const filters = filterBar(dishes, () =>
      groups.forEach((g) => (g.hidden = $$(".plats > li", g).every((d) => d.hidden))));
    filters.setAttribute("aria-label", "Envie de");
    const priced = dishes.filter((d) => d.dataset.prix);
    const pick = "choix" in menu.dataset && priced.length >= 4;
    if (pick) tools.append(el("p", { textContent: "Touchez + pour préparer votre table et voir le total. Rien n’est commandé." }));
    if (filters.children.length) tools.append(filters);
    if (tools.children.length) menu.before(tools);
    if (!pick) return dishSheets(menu, dishes);

    const euros = (v) => `${v.toFixed(2).replace(".", ",").replace(",00", "")}\u00a0€`;
    const key = `choix:${location.pathname}`;
    const counts = new Map();
    let people = 2;
    try {
      const old = JSON.parse(sessionStorage.getItem(key) || "{}");
      priced.forEach((d) => {
        const n = Number(old.plats?.[$(".nom", d).textContent]);
        if (n > 0 && n < 100) counts.set(d, Math.floor(n));
      });
      if (old.personnes >= 1 && old.personnes <= 30) people = Math.floor(old.personnes);
    } catch { /* stockage bloqué ou illisible */ }

    const stepper = (name, step) => {
      const less = iconButton(`Retirer : ${name}`, "M5 12h14");
      const more = iconButton(`Ajouter : ${name}`, "M12 5v14M5 12h14");
      const out = el("output");
      more.className = "plus";
      less.onclick = () => step(-1);
      more.onclick = () => step(1);
      const show = (n, min = 0) => {
        out.textContent = n;
        less.hidden = n <= min;
        out.hidden = !min && !n;
        more.toggleAttribute("data-pris", n > min);
      };
      return { box: el("span", { className: "pas" }, less, out, more), show, more };
    };

    const phone = $('a[href^="tel:"]');
    const call = () => phone && el("a", { className: "btn", href: phone.href, textContent: "Appeler" });
    const summary = el("p");
    summary.setAttribute("role", "status");
    const see = el("button", { type: "button", className: "btn", textContent: "Voir la liste" });
    const bar = el("div", { className: "choix-barre" }, summary, see);
    menu.append(bar);

    const list = el("ul"), total = el("p", { className: "total" }), share = el("p", { className: "note" });
    const heading = el("h2", { textContent: "Votre choix", id: "votre-choix" });
    const guests = stepper("une personne", (way) => { people = Math.min(30, Math.max(1, people + way)); draw(); });
    const close = closeButton();
    const panel = el("dialog", { className: "fiche choix-table" }, close, el("div", { className: "texte" },
      heading, list, el("div", { className: "ligne" }, el("span", { textContent: "Nombre de personnes" }), guests.box),
      total, share, ...[call()].filter(Boolean)));
    panel.setAttribute("aria-labelledby", heading.id);
    document.body.append(panel);
    close.onclick = () => panel.close();
    panel.addEventListener("click", (e) => e.target === panel && panel.close());
    see.onclick = () => { panel.showModal(); panel.scrollTop = 0; };

    const change = (d, way) => {
      const n = Math.max(0, (counts.get(d) || 0) + way);
      if (n) counts.set(d, n); else counts.delete(d);
      draw();
    };
    const lines = new Map(priced.map((d) => {
      const name = $(".nom", d).textContent;
      const here = stepper(name, (way) => { change(d, way); if (!counts.has(d)) here.more.focus(); });
      const there = stepper(name, (way) => { change(d, way); if (!counts.has(d)) close.focus(); });
      const cost = $(".prix", d);
      const box = el("span", { className: "prix-ligne" });
      cost.replaceWith(box);
      box.append(cost, here.box);
      const row = el("li", {}, el("span", { textContent: name }), there.box);
      swipe(row, () => { counts.delete(d); draw(); });
      return [d, { here, there, row }];
    }));
    const opened = new Map();
    const draw = () => {
      const chosen = priced.filter((d) => counts.has(d));
      const count = chosen.reduce((n, d) => n + counts.get(d), 0);
      const sum = chosen.reduce((n, d) => n + counts.get(d) * Number(d.dataset.prix), 0);
      lines.forEach(({ here, there, row }, d) => {
        const n = counts.get(d) || 0;
        here.show(n);
        there.show(n);
        if (n && !row.isConnected) list.insertBefore(row, chosen.slice(chosen.indexOf(d) + 1).map((x) => lines.get(x).row).find((x) => x.isConnected) || null);
        if (!n) row.remove();
      });
      opened.forEach((s, d) => s.show(counts.get(d) || 0));
      guests.show(people, 1);
      roll(summary, count ? `Votre choix (${count}) : ${euros(sum)}` : "");
      roll(total, `Total : ${euros(sum)}`);
      share.textContent = `Soit environ ${euros(sum / people)} par personne. Prix indicatifs, rien n’est commandé : gardez cette liste sous les yeux pour appeler.`;
      bar.hidden = !count;
      document.body.classList.toggle("choix-en-cours", count > 0);
      if (!count && panel.open) panel.close();
      try {
        sessionStorage.setItem(key, JSON.stringify({
          personnes: people, plats: Object.fromEntries(chosen.map((d) => [$(".nom", d).textContent, counts.get(d)])),
        }));
      } catch { /* stockage bloqué */ }
    };
    dishSheets(menu, dishes, (d) => {
      if (!lines.has(d)) return "";
      if (!opened.has(d)) opened.set(d, stepper($(".nom", d).textContent, (way) => change(d, way)));
      opened.get(d).show(counts.get(d) || 0);
      return opened.get(d).box;
    });
    draw();
  });

  /* Objets vivants : data-geste="secoue | suit | tourne" sur un élément d'une scène. L'objet penche
     vers la souris. Sous le curseur, « secoue » tourne sur lui-même et se lève tant qu'on y reste. Il pèse son poids (ressort),
     puis la boucle s'arrête. Propriétés rotate/translate : le transform de la scène reste intact. */
  if (!calm) $$("[data-geste]").forEach((o) => {
    const kind = o.dataset.geste, zone = o.closest("section") || o;
    const inside = kind === "secoue" ? $$("img, [data-saute]", o) : [];
    const s = { r: 0, vr: 0, y: 0, vy: 0, x: 0, vx: 0, tr: 0, tx: 0, ty: 0, j: 0, vj: 0 };
    const size = () => o.offsetWidth || o.getBoundingClientRect().width;
    let running = false, over = false, last = 0;
    const lift = (on) => { over = on; if (kind === "secoue") { s.tr = on ? -30 : 0; s.ty = on ? -size() * 0.02 : 0; } };
    const frame = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      const pull = (p, v, to, k, c) => { s[v] += (-k * (s[p] - to) - c * s[v]) * dt; s[p] += s[v] * dt; };
      pull("r", "vr", s.tr, 70, 8);
      pull("y", "vy", s.ty, 120, 9);
      pull("x", "vx", s.tx, 120, 12);
      pull("j", "vj", 0, 150, 8);
      o.style.rotate = `${s.r.toFixed(2)}deg`;
      // Une scène centre souvent l'objet avec transform: translate(-50%, -50%) : on compense, il tourne sur place.
      const { e, f } = new DOMMatrix(getComputedStyle(o).transform), a = (s.r * Math.PI) / 180;
      const x = s.x + e - e * Math.cos(a) + f * Math.sin(a), y = s.y + f - e * Math.sin(a) - f * Math.cos(a);
      o.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
      inside.forEach((i) => {
        i.style.translate = `0 ${(-s.j * 0.6).toFixed(1)}%`;
        i.style.scale = (1 + Math.abs(s.j) * 0.008).toFixed(3);
        i.style.rotate = `${(s.j * 0.5).toFixed(2)}deg`;
      });
      const busy = Math.abs(s.vr) + Math.abs(s.vy) + Math.abs(s.vx) + Math.abs(s.vj) > 0.4 || Math.abs(s.r - s.tr) > 0.05;
      if (busy) requestAnimationFrame(frame); else { running = false; o.classList.remove("vif"); }
    };
    const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
    const toss = (force = 1) => {
      if (kind === "suit") return;
      s.vr += (kind === "tourne" ? 420 : -60) * force;
      if (kind === "secoue") { s.vy -= Math.min(260, size() * 0.8) * force; s.vj += 260 * force; }
      o.classList.add("vif");
      wake();
    };
    const hit = (e) => {
      // Un disque autour du centre, un peu plus large une fois dessus : l'objet qui tourne ne tremble pas au bord.
      const b = o.getBoundingClientRect();
      return Math.hypot(e.clientX - (b.left + b.right) / 2, e.clientY - (b.top + b.bottom) / 2) < size() * (over ? 0.62 : 0.52);
    };
    zone.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const b = zone.getBoundingClientRect();
      const dx = (e.clientX - b.left) / b.width - 0.5, dy = (e.clientY - b.top) / b.height - 0.5;
      const reach = Math.min(40, size() * 0.06);
      s.tx = dx * reach * (kind === "suit" ? 2 : 1);
      const now = hit(e);
      if (now && !over) toss();
      lift(now);
      if (kind !== "secoue") s.ty = dy * reach;
      else if (!now) s.tr = dx * 9;
      wake();
    });
    zone.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      lift(false);
      s.tr = s.tx = s.ty = 0;
      wake();
    });
    // Au doigt : elle se lève, reste un instant, et se repose.
    const swing = (force) => { toss(force); if (over || kind !== "secoue") return; lift(true); setTimeout(() => { lift(false); wake(); }, 750); };
    zone.addEventListener("pointerdown", (e) => { if (hit(e)) e.pointerType === "mouse" ? toss(1.2) : swing(1); });
    // Sans souris, l'objet bouge une fois en arrivant : on comprend qu'on peut le toucher.
    if (matchMedia("(hover: none)").matches) new IntersectionObserver((entries, me) => {
      if (entries.some((e) => e.isIntersecting)) { me.disconnect(); setTimeout(() => swing(0.8), 1100); }
    }, { threshold: 0.6 }).observe(o);
  });

  /* Mot expliqué sur place : <dfn data-dit="…">. Une bulle sous le mot, fermée par Échap ou un clic à côté. */
  const words = $$("dfn[data-dit]");
  if (words.length) {
    const bubble = el("p", { className: "bulle", id: "bulle-mot", hidden: true });
    bubble.setAttribute("role", "status");
    let from = null;
    const shut = () => { bubble.hidden = true; from?.setAttribute("aria-expanded", "false"); from = null; };
    const place = () => {
      const w = from.getBoundingClientRect(), host = bubble.offsetParent.getBoundingClientRect();
      const left = Math.max(12, Math.min(w.left + w.width / 2 - bubble.offsetWidth / 2, document.documentElement.clientWidth - bubble.offsetWidth - 12));
      const under = w.bottom + 10 + bubble.offsetHeight < innerHeight;
      bubble.style.left = `${left - host.left}px`;
      bubble.style.top = `${(under ? w.bottom + 10 : w.top - 10 - bubble.offsetHeight) - host.top}px`;
    };
    words.forEach((d) => {
      const b = el("button", { type: "button", className: "mot-dit", textContent: d.textContent });
      b.setAttribute("aria-expanded", "false");
      b.setAttribute("aria-controls", bubble.id);
      b.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const same = from === b;
        shut();
        if (same) return;
        from = b;
        bubble.textContent = b.dit;
        (b.closest("dialog") || document.body).append(bubble);
        bubble.hidden = false;
        b.setAttribute("aria-expanded", "true");
        place();
        if (!calm) bubble.animate([{ opacity: 0, transform: "translateY(-8px) scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.2,.8,.2,1)" });
      };
      b.dit = d.dataset.dit;
      d.replaceChildren(b);
    });
    addEventListener("click", (e) => from && !bubble.contains(e.target) && shut());
    addEventListener("keydown", (e) => e.key === "Escape" && shut());
    addEventListener("resize", shut);
  }

  /* Lien vers un endroit précis d'une autre page : on arrive dessus, sans traverser toute la page.
     Avant, le haut de l'accueil s'affichait et le visiteur se croyait renvoyé au début. */
  const goal = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (goal) {
    const root = document.documentElement;
    const jump = () => { root.style.scrollBehavior = "auto"; goal.scrollIntoView(); };
    let moved = false;
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((e) => addEventListener(e, () => (moved = true), { once: true, passive: true }));
    jump();
    addEventListener("load", () => {
      if (!moved) jump(); // les photos du dessus ont pris leur place
      requestAnimationFrame(() => (root.style.scrollBehavior = ""));
    });
    goal.classList.add("arrivee");
  }

  /* Scène épinglée : l'écran reste fixe, chaque cran de défilement ajoute une étape. Trop haute pour
     l'écran, ou visiteur sans animation : tout est affiché, rien n'est épinglé. */
  const pinned = $$("[data-epingle]");
  if (!calm) pinned.forEach((stage) => {
    const host = stage.closest("section"), steps = $$("[data-etape]", stage);
    /* data-moments : ses enfants se remplacent ; data-eclate="x y" : un morceau qui s'écarte puis revient */
    const turns = $$("[data-moments]", stage).map((m) => [...m.children]);
    const parts = $$("[data-eclate]", stage).map((p) => ({ p, by: p.dataset.eclate.trim().split(/[\s,]+/).map(Number) }))
      .filter(({ by }) => by.length === 2 && by.every(Number.isFinite));
    /* Rien à faire apparaître, mais un css piloté par --avance : l'écran se fixe quand même */
    const own = [...(host?.classList || [])].find((c) => c.startsWith("compo-"));
    const driven = $("[data-compagnon]", stage) || (own && $$("style").some((s) => s.textContent.includes(own) && s.textContent.includes("var(--avance")));
    const last = Math.min(6, Math.max(parts.length || driven ? 3 : 0, ...turns.map((t) => t.length), ...steps.map((s) => +s.dataset.etape || 0)));
    if (!host || last < 2) return;
    const slow = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
    const bar = el("div", { className: "crans" }, ...Array.from({ length: last }, () => el("i")));
    bar.setAttribute("aria-hidden", "true");
    let on = false;
    const top = () => (header && getComputedStyle(header).position === "sticky" ? header.offsetHeight : 0);
    const draw = () => {
      if (!on) return;
      const box = host.getBoundingClientRect(), room = box.height - innerHeight + top();
      const far = Math.min(1, Math.max(0, (top() - box.top) / room));
      const at = Math.min(last, Math.floor(((top() - box.top) / room) * (last + 0.6) + 0.6));
      stage.style.setProperty("--avance", far.toFixed(4));
      turns.forEach((t) => { const n = Math.min(t.length - 1, Math.floor(far * t.length)); t.forEach((x, i) => { x.classList.toggle("la", i === n); x.inert = i !== n; }); });
      parts.forEach(({ p, by }, i) => {
        const late = (i / parts.length) * 0.12, k = slow((far - 0.08 - late) / 0.22) * (1 - slow((far - 0.68 - late) / 0.18));
        p.style.translate = `${by[0] * k}px ${by[1] * k}px`;
      });
      steps.forEach((s) => s.classList.toggle("la", +s.dataset.etape <= at));
      [...bar.children].forEach((i, n) => i.classList.toggle("la", n < at));
      stage.dataset.cran = at;
    };
    const fit = () => {
      host.classList.remove("epinglee");
      stage.classList.add("a-tour"); // les moments se superposent avant de mesurer
      on = stage.scrollHeight <= innerHeight - top() + 2 && innerHeight > 480;
      host.classList.toggle("epinglee", on);
      host.style.setProperty("--crans", last);
      host.style.setProperty("--haut", `${top()}px`);
      stage.classList.toggle("a-tour", on);
      if (!on) {
        steps.forEach((s) => s.classList.add("la"));
        turns.flat().forEach((x) => { x.classList.add("la"); x.inert = false; });
        parts.forEach(({ p }) => (p.style.translate = ""));
        stage.style.removeProperty("--avance");
      }
      draw();
    };
    stage.append(bar);
    fit();
    addEventListener("scroll", draw, { passive: true });
    addEventListener("resize", fit);
    addEventListener("load", fit);
  });

  /* Logo en relief (body.relief) : des copies de l'image empilées en profondeur lui donnent une tranche ;
     elle pivote au défilement et revient de face. Sans image de logo ou sans animation, rien ne change. */
  const flat = document.body.classList.contains("relief") && !calm && $(".site-header .brand img, main .logo img");
  if (flat) {
    const holder = el("span", { className: "relief-logo" }), turn = el("span");
    flat.replaceWith(holder);
    holder.append(turn);
    turn.append(flat);
    for (let i = 1; i <= 9; i++) {
      const copy = flat.cloneNode();
      copy.alt = "";
      copy.style.transform = `translateZ(${-i * 1.6}px)`;
      turn.append(copy);
    }
    const spin = () => (turn.style.transform = `rotateY(${(Math.sin(scrollY / 260) * 34).toFixed(2)}deg)`);
    addEventListener("scroll", spin, { passive: true });
    spin();
  }

  /* Compagnon (data-compagnon) : l'objet de la première scène reste avec le visiteur, réduit, et finit la
     page comme il l'a commencée. Un seul nombre le pilote : --avance repart de 1 et revient à 0. Il ne se
     montre que dans une marge vide d'un grand écran, jamais sur un texte, une photo ou un bouton. */
  const mate = $("main > section [data-compagnon]"), end = $(".site-footer");
  if (mate && end && !calm) {
    const host = mate.closest("section"), twin = mate.cloneNode(true);
    [twin, ...$$("*", twin)].forEach((x) => ["id", "data-etape", "data-entre", "data-geste", "data-compagnon", "data-eclate"].forEach((a) => x.removeAttribute(a)));
    twin.inert = true;
    const box = el("div", { className: `compagnon ${[...host.classList].filter((c) => c.startsWith("compo-")).join(" ")}` }, el("div", {}, twin));
    box.setAttribute("aria-hidden", "true");
    document.body.append(box);
    const busy = "p, h1, h2, h3, h4, a, button, input, textarea, select, label, img, svg, li, dt, dd, td, th, summary, blockquote, canvas, video, dialog";
    let wait = 0;
    const look = () => {
      wait = 0;
      const a = host.getBoundingClientRect(), z = end.getBoundingClientRect();
      const room = z.top - innerHeight - a.bottom, far = room > 0 ? Math.min(1, Math.max(0, -a.bottom / room)) : 1;
      box.style.setProperty("--avance", (1 - far).toFixed(4));
      const b = box.getBoundingClientRect();
      const free = innerWidth >= 1100 && a.bottom < innerHeight * 0.15 && z.top > b.bottom && [0, 0.5, 1].every((x) => [0, 0.5, 1].every((y) =>
        !document.elementsFromPoint(b.left + b.width * x, b.top + b.height * y).some((e) => !box.contains(e) && e.closest(busy))));
      box.classList.toggle("la", free);
    };
    const size = () => {
      const w = mate.offsetWidth || mate.getBoundingClientRect().width, h = mate.offsetHeight || mate.getBoundingClientRect().height;
      if (!w || !h) return;
      twin.style.width = `${w}px`;
      twin.style.height = `${h}px`;
      /* Ouvert, l'objet déborde de sa boîte : on mesure ce qu'il occupe vraiment, à sa taille d'origine */
      box.style.cssText = `--avance:1;--taille:1;--large:${w}px;--haute:${h}px`;
      const frame = box.firstElementChild;
      frame.style.inset = "0 auto auto 0";
      const o = box.getBoundingClientRect();
      const all = [twin, ...$$("*", twin)].map((x) => x.getBoundingClientRect()).filter((r) => r.width && r.height);
      const min = (side) => Math.min(...all.map((r) => r[side])), max = (side) => Math.max(...all.map((r) => r[side]));
      const x = min("left") - o.left, y = min("top") - o.top, tw = max("right") - min("left"), th = max("bottom") - min("top");
      const k = Math.min(1, 220 / tw, 210 / th);
      box.style.cssText = `--taille:${k};--large:${tw * k}px;--haute:${th * k}px`;
      frame.style.inset = `${-y * k}px auto auto ${-x * k}px`;
      look();
    };
    size();
    addEventListener("scroll", () => (wait ||= requestAnimationFrame(look)), { passive: true });
    addEventListener("resize", size);
    addEventListener("load", size);
  }

  /* Arrivées au défilement : la photo se pose, puis le texte arrive. Une seule fois, seulement ce qui
     est encore plus bas que l'écran ; sans ce script tout est déjà visible. */
  if (!calm) {
    const MOVES = {
      pose: [{ opacity: 0, scale: 1.22, rotate: "-7deg", translate: "0 -14%" }, { opacity: 1, scale: 0.975, rotate: "1deg", translate: "0 0", offset: 0.62 }, { scale: 1, rotate: "0deg", translate: "0 0" }],
      ouvre: [{ clipPath: "inset(0 0 100% 0)", scale: 1.12 }, { clipPath: "inset(0 0 0 0)", scale: 1 }],
      gauche: [{ opacity: 0, translate: "-16vw 0", rotate: "-4deg" }, { opacity: 1, translate: "0 0", rotate: "0deg" }],
      droite: [{ opacity: 0, translate: "16vw 0", rotate: "4deg" }, { opacity: 1, translate: "0 0", rotate: "0deg" }],
      monte: [{ opacity: 0, translate: "0 2.6rem" }, { opacity: 1, translate: "0 0" }],
      lettres: [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1 }],
    };
    /* Lettres qui défilent puis se posent. Le texte suit l'horloge de l'animation : il sait donc repartir. */
    const letters = (x, a) => {
      if (x.children.length) return;
      const said = (x.dit ??= x.textContent), pool = said.replace(/\s/g, "") || "a";
      x.setAttribute("aria-label", said);
      const tick = () => {
        const p = a.effect?.getComputedTiming().progress;
        if (a.playState !== "running" && a.playState !== "paused" || p == null) { x.textContent = said; return; }
        const fixed = Math.floor(p * 1.15 * said.length);
        x.textContent = [...said].map((c, i) => (i < fixed || !c.trim() ? c : pool[Math.floor(Math.random() * pool.length)])).join("");
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const free = (x) => {
      const s = getComputedStyle(x);
      return s.animationName === "none" && s.translate === "none" && s.rotate === "none" && s.scale === "none" && s.opacity === "1";
    };
    const skip = "dialog, details, [hidden], [data-epingle], [data-geste], .site-header, .site-footer, .hero-photo, .hero-split, .hero-type, .hero-vue, .page-head, .rappel, .form, label, [data-biblio], [data-effet], nav";
    const sections = $$("main > section, main > div > section").filter((s) => !s.matches("[data-effet], [data-biblio]") || $("[data-entre]", s));
    let side = 0;
    const cast = sections.map((s, n) => {
      const asked = $$("[data-entre]", s).filter((x) => x.dataset.entre in MOVES || x.dataset.entre === "mots");
      if (asked.length || !n) return asked;
      if (s.matches(".scene:not(.dessin)")) return [];
      const shots = $$("figure, img", s).filter((x) => !x.closest(skip) && !x.parentElement.closest("figure") && x.offsetWidth > 160 && free(x)).slice(0, 6);
      const said = $$("h2, h3, p, .btn, .plats > li, .rows > li, .cards > *", s)
        .filter((x) => !x.closest(skip) && !x.closest("figure") && !x.parentElement.closest(".plats > li, .rows > li, .cards > *") && !shots.some((i) => i.contains(x) || x.contains(i)) && free(x)).slice(0, 60);
      shots.forEach((x) => (x.dataset.entre = shots.length > 1 ? "monte" : ["pose", "gauche", "ouvre", "droite"][side++ % 4]));
      said.forEach((x) => (x.dataset.entre = x.matches("h2") && !x.children.length ? "mots" : "monte"));
      return [...shots, ...said].filter((x) => x.dataset.entre !== "non");
    }).flat();
    const split = (h) => {
      if (h.children.length) return [h];
      const parts = h.textContent.trim().split(/\s+/).map((t) => el("mot-entre", { textContent: t }) /* pas un span : la scène peut styler les siens */);
      h.replaceChildren(...parts.flatMap((p, i) => (i ? [" ", p] : [p])));
      return parts;
    };
    const isShot = (x) => x.matches("figure, img, svg, [data-entre=pose], [data-entre=ouvre]") || !!$("img", x);
    const move = (x, wait) => {
      const kind = x.dataset.entre;
      const cut = kind === "ouvre" && getComputedStyle(x).clipPath !== "none";
      const parts = kind === "mots" ? (x.mots ??= split(x)) : [x];
      const list = parts.map((p, i) => p.animate(MOVES[kind === "mots" ? "monte" : cut ? "pose" : kind], {
        duration: { pose: 950, ouvre: 1100, gauche: 950, droite: 950, lettres: 1100 }[kind] || 620,
        delay: wait + i * 60, easing: kind === "lettres" ? "linear" : "cubic-bezier(.2,.75,.2,1)", fill: "both",
      }));
      if (kind === "lettres") letters(x, list[0]);
      return list;
    };
    /* Dans les deux sens : en descendant l'élément arrive, en remontant il repart, et il revient à la
       descente suivante. Coupé en plein mouvement, il fait demi-tour. */
    const turn = (x, on, wait = 0) => {
      x.la = on;
      if (x.moves) return x.moves.forEach((a) => a.reverse());
      const mine = (x.moves = move(x, on ? wait : 0));
      x.classList.remove("attend");
      if (!on) mine.forEach((a) => { a.updatePlaybackRate(1.7); a.reverse(); });
      Promise.all(mine.map((a) => a.finished)).then(() => {
        x.classList.toggle("attend", !x.la);
        x.moves = null;
        mine.forEach((a) => a.cancel()); // rien ne reste collé : la scène garde ses propres effets
      }, () => {});
    };
    // Place dans la page sans les mouvements en cours, sinon l'élément se déclencherait lui-même.
    const place = (x) => {
      let y = 0;
      for (let n = x instanceof HTMLElement ? x : x.parentElement.closest("div, figure, section"); n; n = n.offsetParent) y += n.offsetTop;
      return y;
    };
    const moving = cast.filter((x) => place(x) > innerHeight);
    let first = true, asked = false;
    const check = () => {
      asked = false;
      const line = scrollY + innerHeight * 0.82;
      const lowest = document.documentElement.scrollHeight - innerHeight * 0.18 - 40; // bas de page : jamais bloqué
      const changed = moving.map((x) => [x, Math.min(place(x), lowest) <= line]).filter(([x, on]) => on !== (x.la ?? true));
      if (first) changed.forEach(([x]) => { x.la = false; x.classList.add("attend"); });
      else {
        const come = changed.filter(([, on]) => on).map(([x]) => x);
        const shots = come.filter(isShot), said = come.filter((x) => !isShot(x));
        // sauté par un lien, donc déjà au-dessus de l'écran : visible sans animation
        const go = (x, wait) => {
          if (x.moves || x.getBoundingClientRect().bottom > 0) return turn(x, true, wait);
          x.la = true;
          x.classList.remove("attend");
        };
        shots.forEach((x, i) => go(x, i * 130));
        said.forEach((x, i) => go(x, (shots.length ? 380 : 0) + Math.min(i, 9) * 90));
        changed.filter(([, on]) => !on).forEach(([x]) => turn(x, false));
      }
      first = false;
    };
    if (moving.length) {
      document.documentElement.classList.add("arrivees");
      check();
      const ask = () => { if (!asked) { asked = true; requestAnimationFrame(check); } };
      addEventListener("scroll", ask, { passive: true });
      new ResizeObserver(ask).observe(document.body);
    }
    addEventListener("beforeprint", () => $$(".attend").forEach((x) => x.classList.remove("attend")));
  }

  /* Offre qui défile : flèches, et filtres tirés de data-pour="Bureaux, Commerce" */
  $$(".rail").forEach((rail) => {
    const items = $$(":scope > li", rail);
    const { box, list: [before, after] } = arrows("Précédent", "Suivant");
    const limits = () => {
      before.disabled = rail.scrollLeft < 8;
      after.disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 8;
      box.hidden = before.disabled && after.disabled;
      box.style.visibility = box.hidden ? "hidden" : "";
    };
    const move = (way) => {
      const step = items.find((i) => !i.hidden).offsetWidth + 24;
      const count = Math.max(1, Math.floor(rail.clientWidth / step) - 1);
      rail.scrollBy({ left: way * step * count, behavior: calm ? "auto" : "smooth" });
    };
    before.onclick = () => move(-1);
    after.onclick = () => move(1);
    const filters = filterBar(items, () => { rail.scrollLeft = 0; limits(); });
    rail.before(el("div", { className: "rail-tete" }, filters, box));
    rail.addEventListener("scroll", limits, { passive: true });
    addEventListener("resize", limits);
    limits();
  });

  /* Fiches ouvertes sur place */
  $$("dialog.fiche:not(:has(> .fermer))").forEach((d) => {
    const b = closeButton();
    b.onclick = () => d.close();
    d.prepend(b);
    d.addEventListener("click", (e) => (e.target === d || e.target.closest("a[href]")) && d.close());
    $$(`a[href="#${d.id}"]`).forEach((a) =>
      a.addEventListener("click", (e) => { e.preventDefault(); d.showModal(); d.scrollTop = 0; }));
  });

  /* Actualités : data-montre="3" */
  $$(".actus[data-montre]").forEach((list) => {
    const rest = $$("li", list).slice(Number(list.dataset.montre) || 3);
    if (!rest.length) return;
    const label = `Voir les ${list.children.length} articles`;
    const b = el("button", { type: "button", className: "btn", textContent: label });
    const show = (on) => {
      rest.forEach((x) => (x.hidden = !on));
      b.textContent = on ? "Voir moins" : label;
      b.setAttribute("aria-expanded", String(on));
    };
    b.onclick = () => show(rest[0].hidden);
    show(false);
    list.after(b);
  });

  /* Formulaires. data-envoi="__API_URL__/api/contact" : envoi réel ; sinon démonstration, dite telle
     quelle. Les champs autres que nom et e-mail sont réunis dans le message. */
  const digits = (v) => v.replace(/\D/g, "");
  const status = (form) => {
    let p = $(".form-etat", form);
    if (!p) {
      p = el("p", { className: "form-etat" });
      p.setAttribute("role", "status");
      form.append(p);
    }
    return p;
  };
  const payload = (form) => {
    const out = { name: "", email: "", telephone: "", website: "" }, lines = new Map();
    let free = "";
    for (const [key, raw] of new FormData(form)) {
      const value = typeof raw === "string" ? raw.trim() : raw.name;
      if (!value) continue;
      if (key === "message") { free = value; continue; }
      if (key in out) { out[key] = value; if (key !== "telephone") continue; }
      lines.set(key, [...(lines.get(key) || []), value]);
    }
    const label = (k) => k.charAt(0).toUpperCase() + k.slice(1).replace(/[-_]/g, " ");
    out.message = [...[...lines].map(([k, v]) => `${label(k)} : ${v.join(", ")}`), free].filter(Boolean).join("\n");
    out.name ||= form.classList.contains("etapes") ? "Demande de devis" : "Demande de rappel";
    return out;
  };
  const send = async (form) => {
    const say = status(form), url = form.dataset.envoi, button = $(".btn", form);
    if (!url) { say.textContent = "Démonstration : rien n'est envoyé."; return; }
    button.disabled = true;
    say.textContent = "Envoi en cours.";
    try {
      const r = await fetch(url, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload(form)),
      });
      if (!r.ok) throw new Error(String(r.status));
      form.reset();
      form.dispatchEvent(new Event("envoye"));
      say.textContent = form.dataset.merci || "Votre demande est bien envoyée.";
      announce("C’est envoyé", say.textContent);
    } catch {
      say.textContent = "L'envoi n'a pas marché. Réessayez, ou appelez-nous.";
    }
    button.disabled = false;
  };
  $$('input[type="tel"]').forEach((i) => i.addEventListener("change", () => {
    if (/^0\d{9}$/.test(digits(i.value))) i.value = digits(i.value).replace(/(\d{2})(?=\d)/g, "$1 ");
  }));
  $$("form.form, form.form-rappel").forEach((form) => {
    if (form.classList.contains("etapes")) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const tel = $('input[type="tel"]', form);
      if (form.classList.contains("form-rappel") && !/^(0\d{9}|33\d{9})$/.test(digits(tel.value))) {
        status(form).textContent = "Entrez un numéro à 10 chiffres.";
        refuse(tel);
        tel.focus();
        return;
      }
      send(form);
    });
  });

  /* Demande en plusieurs étapes */
  $$("form.etapes").forEach((form) => {
    const steps = $$(":scope > fieldset", form);
    const final = $('button[type="submit"]', form) || el("button", { type: "submit", className: "btn", textContent: "Envoyer" });
    const label = final.textContent;
    const list = el("ol", { className: "progres" }, ...steps.map((s) =>
      el("li", { textContent: s.dataset.etape || $("legend", s)?.textContent || "" })));
    const back = el("button", { type: "button", className: "btn-ghost", textContent: "Retour" });
    const count = el("p", { className: "compte" });
    form.noValidate = true;
    form.prepend(count, list);
    form.append(el("div", { className: "form-bas" }, back, final));
    const say = status(form);
    let step = 0;
    const go = (n, moved = true) => {
      step = n;
      steps.forEach((s, i) => (s.hidden = i !== n));
      [...list.children].forEach((li, i) => {
        li.classList.toggle("fait", i < n);
        if (i === n) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      });
      back.hidden = !n;
      count.textContent = `Étape ${n + 1} sur ${steps.length}`;
      if (moved) { // le bouton touché a disparu : la question suivante est annoncée
        const ask = $("legend", steps[n]);
        if (ask) { ask.tabIndex = -1; ask.focus({ preventScroll: true }); }
      }
      final.textContent = n === steps.length - 1 ? label : "Continuer";
      say.textContent = "";
      if (moved && form.getBoundingClientRect().top < 70) {
        scrollTo({ top: scrollY + form.getBoundingClientRect().top - 90, behavior: calm ? "auto" : "smooth" });
      }
    };
    back.onclick = () => go(step - 1);
    form.addEventListener("envoye", () => go(0, false));
    /* Un seul choix possible : le toucher suffit. Au clavier, les flèches changent le choix sans avancer. */
    let touched = -1e4;
    form.addEventListener("pointerup", () => (touched = performance.now()));
    form.addEventListener("change", (e) => {
      const from = step;
      if (!e.target.matches('.choix.un input') || performance.now() - touched > 700 || $$(".choix, label:not(.choix label)", steps[from]).length > 1 || from >= steps.length - 1) return;
      touched = -1e4;
      setTimeout(() => step === from && go(from + 1), calm ? 0 : 260);
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const wrong = $$("input, select, textarea", steps[step]).find((i) => !i.checkValidity());
      if (wrong) { wrong.reportValidity(); return; }
      const choice = $(".choix[data-requis]", steps[step]);
      if (choice && !$(":checked", choice)) { say.textContent = "Choisissez au moins une ligne."; refuse($("input", choice)); return; }
      const tel = $('input[type="tel"][required]', steps[step]);
      if (tel && !/^\d{10,15}$/.test(digits(tel.value))) { say.textContent = "Entrez un numéro à 10 chiffres."; refuse(tel); tel.focus(); return; }
      if (step < steps.length - 1) go(step + 1); else send(form);
    });
    go(0, false);
    /* « Demander un devis pour mon commerce » : la prestation d'où l'on vient est déjà cochée. */
    const picks = $$(".choix input", steps[0]);
    const roots = (t) => new Set((t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().match(/[a-z]{4,}/g) || []).map((m) => m.slice(0, 5)));
    let wish = "";
    try { wish = sessionStorage.getItem("besoin") || ""; sessionStorage.setItem("besoin", ""); } catch { /* bloqué */ }
    if (wish && picks.length) {
      const said = roots(wish), words = picks.map((i) => roots(i.value));
      // un mot commun à plusieurs lignes (« nettoyage ») ne départage rien
      const score = words.map((w) => [...w].filter((x) => said.has(x) && words.filter((o) => o.has(x)).length === 1).length);
      const best = Math.max(...score);
      if (best && score.filter((n) => n === best).length === 1) picks[score.indexOf(best)].checked = true;
    }
  });
  addEventListener("click", (e) => {
    const link = e.target.closest?.("main a[href]");
    if (!link || link.pathname === location.pathname) return;
    const from = link.closest("article, .card, li, .fiche");
    try { sessionStorage.setItem("besoin", `${(from && $("h2, h3", from)?.textContent) || ""} ${link.textContent}`); } catch { /* bloqué */ }
  }, true);

  /* Rappel discret : proposé une fois par visite sur ordinateur, à la demande sur téléphone.
     Il s'efface dès qu'un formulaire, le premier écran ou le pied de page est à l'écran. */
  const card = $(".rappel-discret");
  if (card) {
    const button = el("button", { type: "button", className: "btn rappel-bouton", textContent: card.dataset.bouton || "Être rappelé" });
    const close = closeButton(), busy = new Set();
    let seen = false, asked = false;
    try { seen = Boolean(sessionStorage.getItem("rappel")); } catch { /* stockage bloqué */ }
    const show = (on, byUser = false) => {
      asked = on && byUser;
      card.hidden = !on;
      button.hidden = on || busy.size > 0;
      if (byUser) $("input", card)?.focus({ preventScroll: true });
    };
    const done = () => {
      seen = true;
      try { sessionStorage.setItem("rappel", "1"); } catch { /* stockage bloqué */ }
      show(false);
    };
    card.prepend(close);
    card.after(button);
    close.onclick = done;
    button.onclick = () => show(true, true);
    $$('a[href="#rappel-discret"]').forEach((a) =>
      a.addEventListener("click", (e) => { e.preventDefault(); show(true, true); }));
    addEventListener("keydown", (e) => e.key === "Escape" && !card.hidden && done());
    show(false);
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? busy.add(e.target) : busy.delete(e.target)));
      if (!card.hidden) { if (busy.size && !asked) show(false); } else button.hidden = busy.size > 0;
    }, { rootMargin: "0px 0px -12% 0px" });
    $$(".scene, .hero-vue, .hero-photo, .hero-split, .hero-type, .page-head, .form, .rappel, .site-footer").forEach((x) => watch.observe(x));
    const start = scrollY;
    addEventListener("scroll", () => {
      if (seen || busy.size || innerWidth < 900 || scrollY - start < innerHeight * 1.6) return;
      seen = true;
      show(true);
    }, { passive: true });
  }
})();

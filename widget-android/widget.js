const DATI = "https://raw.githubusercontent.com/lucafelosi/fantacalcio-classifica-live/main/risultato.json";
const MIE = ["ALFA ACCIAI", "ORI MARTIN"], NOME = { "ALFA ACCIAI": "Alfa Acciai", "ORI MARTIN": "Ori Martin" }, CORTO = { "ALFA ACCIAI": "Alfa", "ORI MARTIN": "Ori" };
const MINUTI = 15;
const M = Modifier, { Normal, SemiBold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
const K = { ground: ColorProvider("#FFFFFF", "#14161B"), ink: ColorProvider("#14161B", "#FFFFFF"), soft: ColorProvider("#4A4F5A", "#B9BDC6"), box: ColorProvider("#F1F2F4", "#23262D"), accent: ColorProvider("#D0050F", "#FF6B74"), track: ColorProvider("#E1E3E8", "#343842"), paper: ColorProvider("#D0050F", "#FF6B74"), onMate: ColorProvider("#FFFFFF", "#14161B") };
// SYSTEM. K: the colors. E = edge(ctx).
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const well = (K, m, ...kids) => Column(m.background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 12 }), ...kids);
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const digits = (K, text, size = 34) => CompositionLocalProvider(LocalLayoutDirection.provides(LayoutDirection.Ltr), Row(M.semantics({ contentDescription: String(text) }), { horizontalArrangement: Arrangement.spacedBy(3), verticalAlignment: Alignment.CenterVertically }, [...String(text)].map(c => (/\p{Nd}/u.test(c) ? Box(M.sizeIn({ minWidth: size * 0.9, minHeight: size * 1.4 }).background(K.paper, RoundedCornerShape(8)), { contentAlignment: Alignment.Center }, say(c, size, FontWeight.Bold, K.onMate)) : say(c, size, FontWeight.Bold, K.ink)))));

widget = {
  initialState: { g: 0, pv: 0, pt: 10, def: false, n: 0, mie: [], at: 0, failed: 0 },
  refreshMinutes: MINUTI,
  leftOut: { small: ["refresh"], tall: ["refresh"] },
  async load(ctx) {
    const r = await fetch(DATI);
    if (!r.ok) throw new Error("status " + r.status);
    const d = await r.json();
    if (!d || !Array.isArray(d.mie)) throw new Error("bad shape");
    const s = ctx.state;
    s.g = +d.giornata || 0; s.pv = +d.partiteConVoti || 0; s.pt = +d.partiteTotali || 10; s.def = !!d.definitiva; s.n = +d.squadre || 0;
    s.mie = MIE.map(nome => d.mie.find(m => m && m.nome === nome)).filter(Boolean).map(m => ({ nome: m.nome, pos: +m.posizione || 0, pt: +m.punti || 0, sim: +m.simulato || 0, att: +m.inAttesa || 0, gap: +m.distaccoDallaPrima || 0, gen: m.generale && +m.generale.posizione > 0 ? +m.generale.posizione : 0 }));
    s.at = ctx.now; s.failed = 0;
  },
  actions: { async refresh(ctx) { try { await widget.load(ctx); } catch (e) { ctx.state.failed = (ctx.state.failed || 0) + 1; } } },
  render(ctx) {
    const s = ctx.state, E = edge(ctx), W = ctx.width, H = ctx.height, f = ctx.size, small = f === "small", inW = W - 2 * E, inH = H - 2 * E, flat = H < 160 && W >= 230, fs = Math.min(ctx.fontScale, 1.2);
    const num = new Intl.NumberFormat(ctx.locale, { maximumFractionDigits: 1 }), has = s.mie.length > 0;
    const root = x => Surface({ color: K.ground, contentColor: K.ink }, x);
    const late = has && ctx.now - s.at > 2 * MINUTI * 60000, hours = Math.round((ctx.now - s.at) / 3600000);
    const state = late ? (hours < 1 ? "meno di 1 h fa" : hours + " h fa") : s.def ? "completa" : s.pv + "/" + s.pt + " partite";
    const headText = room => (has ? "Giornata " + s.g + (room >= 210 ? " \u00B7 " + state : "") : "Fantacalcio");
    const refresh = disc("arrowClockwise", "Aggiorna", action("refresh"), K.track, K.ink, M, 36);
    const top = bar => Row(M.fillMaxWidth().heightIn({ min: bar ? 36 : 20 }), { verticalAlignment: middle }, say(headText(inW - (bar ? 44 : 0)), 15, Normal, K.soft, M.weight(1)), bar ? refresh : null);
    if (!has) return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: gap(4) }, top(!small && f !== "tall"), say(ctx.loadError || s.failed ? "Nessun dato ora" : "Carico i dati", 20, FontWeight.Bold, K.ink, M, { maxLines: 2 })));
    const away = m => (m.gap > 0 ? "\u2212" + num.format(m.gap) : "0"), ord = m => m.gen + "\u00B0", withGen = s.mie.every(m => m.gen > 0);
    // Small: each team a line with its name and simulated score, and its position on tiles at the end.
    if (small) { const size = inH >= 150 && inW >= 120 ? 28 : 20, each = (inH - 20) / 2, k = Math.max(1, Math.min(3, Math.floor((each - 19 * fs) / (19 * fs))));
      return root(Column(M.fillMaxSize().padding(E), top(false), LazyColumn(M.fillMaxWidth().weight(1), items(s.mie, { key: m => m.nome }, m => Row(M.fillMaxWidth().fillParentMaxHeight(1 / 2), { horizontalArrangement: gap(8), verticalAlignment: middle },
        Column(M.weight(1), { verticalArrangement: gap(4) }, say(CORTO[m.nome], 13, SemiBold, K.ink), [["Sim. ", num.format(m.sim)], ["Dist. ", away(m)], withGen ? ["Gen. ", ord(m)] : null, ["Punti ", num.format(m.pt)]].filter(Boolean).slice(0, k).map(([x, y]) => say(x + y, 13, Normal, K.soft))), digits(K, m.pos, size)))))); }
    // Wide: one line for each team: position, name, then the values in columns.
    const cell = (name, value, w) => Column(M.width(w), { verticalArrangement: gap(4), horizontalAlignment: Alignment.End }, say(name, 13, Normal, K.soft), say(value, 13, SemiBold, K.ink));
    const lineOf = (m, size, cols) => Row(M.fillMaxWidth().weight(1), { horizontalArrangement: gap(8), verticalAlignment: middle }, digits(K, m.pos, size),
      say(inW - (size * 1.9 + 8) - cols * (Math.round(42 * fs) + 8) >= 96 ? NOME[m.nome] : CORTO[m.nome], 15, SemiBold, K.ink, M.weight(1)),
      [["Sim.", num.format(m.sim)], ["Dist.", away(m)], withGen ? ["Gen.", ord(m)] : null, ["Punti", num.format(m.pt)]].filter(Boolean).slice(0, cols).map(([a, b]) => cell(a, b, Math.round(42 * fs))));
    if (flat) return root(Row(M.fillMaxSize().padding({ horizontal: E, vertical: 8 }), { horizontalArrangement: gap(12), verticalAlignment: middle },
      s.mie.map(m => Row(M.weight(1), { horizontalArrangement: gap(8), verticalAlignment: middle }, digits(K, m.pos, 20), say(CORTO[m.nome] + "\n" + num.format(m.sim) + " sim.", 13, SemiBold, K.ink, M.weight(1), { maxLines: 2 })))));
    if (f === "wide") { const size = inW >= 300 ? 28 : 20, cols = Math.max(2, Math.min(4, Math.floor((inW - (size * 1.9 + 8) - 44) / (50 * fs))));
      return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: gap(4) }, top(true), s.mie.map(m => lineOf(m, size, cols)))); }
    // Tall and large: each team in its box: name, position, its place among all the teams as dots, the values.
    const card = (m, w, h, mod) => { const pad = w < 120 ? 10 : 14, inner = w - 2 * pad, size = inner >= 100 ? 28 : 20, headH = 20 * fs + 6 + size * 1.4;
      const k = Math.max(1, Math.min(5, Math.floor((h - 2 * pad - headH - 6) / (25 * fs)))), left = h - 2 * pad - headH - k * 25 * fs, dots = left >= 40 && s.n > 0;
      if (h - 2 * pad < headH + 6 + 25 * fs) return Row(mod.background(K.box, RoundedCornerShape(16)).padding(pad), { horizontalArrangement: gap(10), verticalAlignment: middle }, digits(K, m.pos, size),
        Column(M.weight(1), { verticalArrangement: gap(4) }, say(inner - size * 1.9 - 10 >= 96 ? NOME[m.nome] : CORTO[m.nome], 15, SemiBold, K.ink), say("Sim. " + num.format(m.sim), 13, Normal, K.soft), h - 2 * pad >= 62 * fs ? say("Dist. " + away(m), 13, Normal, K.soft) : null));
      const rows = [[inner < 100 ? "Sim." : "Simulato", num.format(m.sim)], ["Dist. 1\u00B0", away(m)], withGen ? ["Generale", ord(m)] : null, ["Punti", num.format(m.pt)], ["Attesa", String(m.att)]].filter(Boolean).slice(0, k);
      return Column(mod.background(K.box, RoundedCornerShape(16)).padding(pad), { verticalArrangement: gap(6) },
        say(inner >= 96 ? NOME[m.nome] : CORTO[m.nome], 15, SemiBold, K.ink),
        Row({ horizontalArrangement: gap(8), verticalAlignment: middle }, digits(K, m.pos, size), say(inner >= 100 ? "su " + s.n : "/" + s.n, 13, Normal, K.soft)),
        dots ? Dots(M.fillMaxWidth().weight(1).semantics({ contentDescription: "Posizione " + m.pos + " su " + s.n }), { data: Array.from({ length: s.n }, (_, i) => (i === m.pos - 1 ? 1 : i > m.pos - 1 ? 0.3 : 0)), columns: w >= 150 ? 14 : 10, gap: 0.3, color: K.accent, today: m.pos - 1 }) : Spacer(M.weight(1)),
        rows.map(([a, b]) => Row(M.fillMaxWidth(), { verticalAlignment: middle }, say(a, 13, Normal, K.soft, M.weight(1)), say(b, 13, SemiBold, K.ink)))); };
    if (f === "tall") { const h = (inH - 28 - 10) / 2;
      return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: gap(10) }, top(false), s.mie.map(m => card(m, inW, h, M.fillMaxWidth().weight(1))))); }
    const bw = Math.floor((inW - 12) / 2), h = inH - 44;
    return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: gap(8) }, top(true), Row(M.fillMaxWidth().weight(1), { horizontalArrangement: gap(12) }, s.mie.map(m => card(m, bw, h, M.weight(1).fillMaxHeight())))));
  },
};

const DATI = "https://raw.githubusercontent.com/lucafelosi/fantacalcio-classifica-live/main/risultato.json";
const MIE = ["ALFA ACCIAI", "ORI MARTIN"], NOME = { "ALFA ACCIAI": "Alfa Acciai", "ORI MARTIN": "Ori Martin" }, CORTO = { "ALFA ACCIAI": "Alfa", "ORI MARTIN": "Ori" };
const MINUTI = 15;
const FOTO = "https://raw.githubusercontent.com/lucafelosi/fantacalcio-classifica-live/main/sfondo/";   // my own photo, cut for the low and for the high sizes
const M = Modifier, { Normal, SemiBold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy;
const K = { ground: ColorProvider("#0F1420", "#0F1420"), ink: ColorProvider("#FFFFFF", "#FFFFFF"), soft: ColorProvider("#A9B4C6", "#A9B4C6"), box: Color("#0B0F18").copy({ alpha: 0.38 }), accent: ColorProvider("#2EE66B", "#2EE66B"), track: ColorProvider("#2A3448", "#2A3448") };
// The two shirts, drawn in the teams' colors only: [color, path] in a 100 x 96 field.
const BODY = "M30 6L10 14L2 34L16 42L22 32L22 92L78 92L78 32L84 42L98 34L90 14L70 6Q50 22 30 6Z", NECK = "M30 6Q50 22 70 6L64 4Q50 14 36 4Z", CUFFS = "M2 34L16 42L18 38L4 30ZM98 34L84 42L82 38L96 30Z";
const SHIRT = { "ALFA ACCIAI": [["#FFFFFF", BODY], ["#E1121A", NECK], ["#E1121A", CUFFS]], "ORI MARTIN": [["#E1121A", BODY], ["#FFFFFF", "M30 6L10 14L7 21Q30 14 50 22Q70 14 93 21L90 14L70 6Q50 22 30 6Z"], ["#1B1B1F", NECK], ["#1B1B1F", CUFFS]] };
const shirt = (nome, w) => Canvas(M.size(w, w * 0.96).semantics({ contentDescription: "Maglia" }), { viewport: [100, 96] }, d => (SHIRT[nome] ?? []).forEach(([c, p]) => d.drawPath({ path: Path(p), color: Color(c) })));
// SYSTEM. K: the colors. E = edge(ctx).
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(size >= 15 && !more?.fontFamily ? { fontFamily: FontFamily.Serif, fontWeight: FontWeight.Bold } : {}), ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const mono = (text, color, m = M) => say(String(text).toUpperCase(), 13, FontWeight.Medium, color, m, { fontFamily: FontFamily.Monospace });   // labels: capitals in the fixed-width face
const well = (K, m, ...kids) => Column(m.background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 12 }), ...kids);
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));

widget = {
  initialState: { g: 0, pv: 0, pt: 10, def: false, n: 0, mie: [], at: 0, failed: 0 },
  refreshMinutes: MINUTI,
  leftOut: { small: ["refresh"], tall: ["refresh"], wide: ["refresh"] },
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
    const root = x => Surface({ color: K.ground, contentColor: K.ink }, Box(M.fillMaxSize(), Image(FOTO + (H > W * 0.8 ? "alto.jpg" : "largo.jpg"), M.size(W, H), { contentScale: ContentScale.Crop, contentDescription: "" }), Box(M.fillMaxSize().background(Color("#000000").copy({ alpha: 0.35 }))), x));
    const late = has && ctx.now - s.at > 2 * MINUTI * 60000, hours = Math.round((ctx.now - s.at) / 3600000);
    const state = late ? (hours < 1 ? "meno di 1 h fa" : hours + " h fa") : s.def ? "completa" : s.pv + "/" + s.pt + " partite";
    const headText = room => (has ? (room < 95 ? "Giorn. " : "Giornata ") + s.g + (room >= 230 ? " \u00B7 " + state : "") : "Fantacalcio");
    const refresh = disc("arrowClockwise", "Aggiorna", action("refresh"), K.track, K.ink, M, 36);
    const top = bar => Row(M.fillMaxWidth().heightIn({ min: bar ? 36 : 20 }), { verticalAlignment: middle }, mono(headText(inW - (bar ? 44 : 0)), K.soft, M.weight(1)), bar ? refresh : null);
    if (!has) return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: gap(4) }, top(!small && f !== "tall"), say(ctx.loadError || s.failed ? "Nessun dato ora" : "Carico i dati", 20, FontWeight.Bold, K.ink, M, { maxLines: 2 })));
    const away = m => (m.gap > 0 ? "\u2212" + num.format(m.gap) : "0"), place = m => m.pos + "\u00B0", ord = m => m.gen + "\u00AA", withGen = s.mie.every(m => m.gen > 0);
    const live = !s.def && !late ? Box(M.size(8).background(K.accent, CircleShape)) : null;
    const head = bar => Row(M.fillMaxWidth().heightIn({ min: bar ? 36 : 17 }), { horizontalArrangement: gap(6), verticalAlignment: middle }, live, mono(headText(inW - (bar ? 44 : 0) - 14), K.soft, M.weight(1)), bar ? refresh : null);
    // A team's line: shirt, name over its values, the position large at the end with the gap from first under it.
    const lineOf = (m, w, h, mod) => { const pad = w < 200 ? 8 : 12, inner = w - 2 * pad, avail = h - 6, big = avail >= 61 * fs && inner >= 250 ? 34 : avail >= 54 * fs && inner >= 180 ? 28 : 20, two = avail >= (big * 1.25 + 19) * fs;
      const box = mod.background(K.box, RoundedCornerShape(16)).padding({ horizontal: pad, vertical: 3 }), gen = withGen ? "Gen. " + ord(m) : num.format(m.pt) + " pt";
      if (inner < 130) return Column(box, { verticalArrangement: gap(4, Alignment.CenterVertically) }, Row(M.fillMaxWidth(), { verticalAlignment: middle }, say(CORTO[m.nome], 15, SemiBold, K.ink, M.weight(1)), say(place(m), 15, FontWeight.Bold, K.ink)), avail >= 44 * fs ? mono(gen, K.soft) : null);
      const sw = Math.min(inner >= 250 ? 44 : 32, Math.floor(avail / 0.96)), endW = Math.max(big * 1.9, two && inner >= 250 ? 96 * fs : 0), mid = inner - sw - 10 - endW - 10, full = mid >= 140 * fs;
      return Row(box, { horizontalArrangement: gap(10), verticalAlignment: middle }, shirt(m.nome, sw),
        Column(M.weight(1), { verticalArrangement: gap(4) }, say(mid >= 96 * fs ? NOME[m.nome] : CORTO[m.nome], 15, SemiBold, K.ink), two ? mono(full ? num.format(m.pt) + " pt" + (withGen ? " \u00B7 Gen. " + ord(m) : "") : gen, K.soft) : null),
        Column({ horizontalAlignment: Alignment.End, verticalArrangement: gap(2) }, Row({ verticalAlignment: Alignment.Top }, say(m.pos, big, FontWeight.Bold, K.ink, M.semantics({ contentDescription: "Posizione " + m.pos })), say("\u00B0", big, FontWeight.Light, K.soft)), two ? mono(inner >= 250 ? away(m) + " dal 1\u00B0" : away(m), K.soft) : null)); };
    if (small) { const each = (inH - 20 - 8) / 2;
      return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: gap(8) }, head(false), LazyColumn(M.fillMaxWidth().weight(1), { verticalArrangement: gap(6) }, items(s.mie, { key: m => m.nome }, m => lineOf(m, inW, each - 6, M.fillMaxWidth().fillParentMaxHeight(0.48)))))); }
    if (flat) return root(Row(M.fillMaxSize().padding({ horizontal: E, vertical: 8 }), { horizontalArrangement: gap(8), verticalAlignment: middle }, s.mie.map(m => lineOf(m, (W - 2 * E - 8) / 2, H - 16, M.weight(1).fillMaxHeight()))));
    if (f === "wide") { const each = (inH - 17 - 12) / 2;
      return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: gap(6) }, head(false), s.mie.map(m => lineOf(m, inW, each, M.fillMaxWidth().weight(1))))); }
    // Tall and large: each team in its box: the line, its place among all the teams as dots, the values.
    const card = (m, w, h, mod) => { const pad = w < 200 ? 10 : 14, inner = w - 2 * pad, wideCard = inner >= 250, sw = inner < 100 ? 28 : wideCard ? 52 : 36, topH = Math.max(sw, 24 + 17 * fs);
      if (wideCard && h - 2 * pad < topH + 12 + 40 * fs) return lineOf(m, w, h, mod);
      const list = [["Dal 1\u00B0", away(m)], ["Punti", num.format(m.pt)], withGen ? ["Generale", ord(m)] : null, ["In attesa", String(m.att)]].filter(Boolean);
      const k = wideCard ? list.length : Math.max(0, Math.min(3, Math.floor((h - 2 * pad - topH - 8) / (23 * fs)))), valuesH = wideCard ? 40 * fs : k * 23 * fs, left = h - 2 * pad - topH - valuesH - 16, dots = left >= 40 && s.n > 0;
      const values = wideCard ? Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.SpaceBetween }, list.map(([a, b]) => Column({ verticalArrangement: gap(4) }, mono(a, K.soft), say(b, 15, SemiBold, K.ink))))
        : Column(M.fillMaxWidth(), { verticalArrangement: gap(6) }, list.slice(0, k).map(([a, b]) => Row(M.fillMaxWidth(), { verticalAlignment: middle }, mono(inner < 100 ? ({ "In attesa": "Attesa", Generale: "Gen." })[a] ?? a : a, K.soft, M.weight(1)), say(b, 13, SemiBold, K.ink))));
      return Column(mod.background(K.box, RoundedCornerShape(16)).padding(pad), { verticalArrangement: gap(8) },
        Row(M.fillMaxWidth(), { horizontalArrangement: gap(8), verticalAlignment: middle }, shirt(m.nome, sw), Column(M.weight(1), { verticalArrangement: gap(4) }, say(inner - sw - 8 - (wideCard ? 60 : 0) >= 96 * fs ? NOME[m.nome] : CORTO[m.nome], 15, SemiBold, K.ink), wideCard ? null : mono(inner >= 100 ? place(m) + " / " + s.n : place(m), K.soft)),
          wideCard ? Column({ horizontalAlignment: Alignment.End, verticalArrangement: gap(2) }, say(place(m), 28, FontWeight.Bold, K.ink), mono("su " + s.n, K.soft)) : null),
        dots ? Dots(M.fillMaxWidth().weight(1).semantics({ contentDescription: "Posizione " + m.pos + " su " + s.n }), { data: Array.from({ length: s.n }, (_, i) => (i === m.pos - 1 ? 1 : i > m.pos - 1 ? 0.3 : 0)), columns: wideCard ? 24 : 10, gap: 0.3, color: K.accent, today: m.pos - 1 }) : Spacer(M.weight(1)),
        k ? values : null); };
    const bar = f === "large", each = (inH - (bar ? 36 : 20) - 20) / 2;
    return root(Column(M.fillMaxSize().padding(E), { verticalArrangement: gap(10) }, head(bar), s.mie.map(m => card(m, inW, each, M.fillMaxWidth().weight(1)))));
  },
};

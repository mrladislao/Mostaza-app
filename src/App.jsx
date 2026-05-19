import { useState, useEffect, useCallback } from "react";

// ─── DATOS DE LA CHECKLIST ────────────────────────────────────────────────────
const BLOQUES = [
  {
    id: "lobby_ext", icon: "🌿", nombre: "Lobby Exterior",
    items: [
      { id: "le1", texto: "Verificar exterior del local", nota: "" },
      { id: "le2", texto: "Pisos en buen estado y limpios", nota: "" },
      { id: "le3", texto: "Mesas exteriores limpias y en orden", nota: "" },
      { id: "le4", texto: "Macetas en buen estado", nota: "" },
    ]
  },
  {
    id: "lobby_int", icon: "🪑", nombre: "Lobby Interior",
    items: [
      { id: "li1", texto: "Mesas limpias y en orden", nota: "" },
      { id: "li2", texto: "Sillas en buen estado y ordenadas", nota: "" },
      { id: "li3", texto: "Tachos de basura limpios y con bolsa", nota: "" },
      { id: "li4", texto: "Pisos limpios sin residuos", nota: "" },
    ]
  },
  {
    id: "banos", icon: "🚻", nombre: "Baños",
    items: [
      { id: "b1", texto: "Limpieza general de baños", nota: "" },
      { id: "b2", texto: "Firmas de control al día", nota: "Verificar planilla de registro de limpieza" },
    ]
  },
  {
    id: "privado", icon: "🔐", nombre: "Privado",
    items: [
      { id: "p1", texto: "Verificar orden y limpieza del privado", nota: "" },
    ]
  },
  {
    id: "mostrador", icon: "🍦", nombre: "Mostrador",
    items: [
      { id: "m1", texto: "Vencimiento: Canela", nota: "" },
      { id: "m2", texto: "Vencimiento: Cacao", nota: "" },
      { id: "m3", texto: "Vencimiento: Crocantes", nota: "" },
      { id: "m4", texto: "Vencimiento: Conos", nota: "" },
      { id: "m5", texto: "Vencimiento: Salsas", nota: "" },
      { id: "m6", texto: "Vencimiento: Bacon", nota: "" },
      { id: "m7", texto: "Vencimiento: Cheddar", nota: "" },
      { id: "m8", texto: "Vencimiento: Matcha", nota: "" },
    ]
  },
  {
    id: "cocina", icon: "🍔", nombre: "Cocina",
    items: [
      { id: "c1", texto: "Orden general de la línea", nota: "" },
      { id: "c2", texto: "Calidad de la lechuga", nota: "" },
      { id: "c3", texto: "Calidad del cheddar", nota: "" },
      { id: "c4", texto: "Calidad del bacon", nota: "" },
      { id: "c5", texto: "Orden general de cocina", nota: "" },
      { id: "c6", texto: "Orden y vencimiento de la heladera vertical", nota: "" },
      { id: "c7", texto: "Calidad y limpieza del PHU", nota: "Unidad de mantenimiento de calor" },
      { id: "c8", texto: "Calidad y limpieza del Broiler", nota: "" },
      { id: "c9", texto: "Calidad y vencimiento de medialunas", nota: "" },
      { id: "c10", texto: "Calidad y vencimiento de panes", nota: "" },
      { id: "c11", texto: "Orden y limpieza de panadería", nota: "" },
      { id: "c12", texto: "Orden y vencimientos de la pre-cámara", nota: "" },
      { id: "c13", texto: "Orden y vencimientos de la cámara", nota: "" },
      { id: "c14", texto: "Verificar seguridad de la comida", nota: "" },
      { id: "c15", texto: "Pasar el posicionamiento", nota: "" },
    ]
  },
];

const TOTAL_ITEMS = BLOQUES.reduce((a, b) => a + b.items.length, 0);

const estadoOpts = [
  { val: "", label: "—" },
  { val: "ok", label: "OK" },
  { val: "alerta", label: "⚠️" },
  { val: "mal", label: "❌" },
];

function hoyStr() { return new Date().toISOString().split("T")[0]; }
function horaStr() { return new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }); }
function fechaLabel(str) {
  if (!str) return "";
  const [y, m, d] = str.split("-");
  return `${d}/${m}/${y}`;
}
function initChecks() {
  const o = {};
  BLOQUES.forEach(b => b.items.forEach(i => { o[i.id] = { checked: false, estado: "" }; }));
  return o;
}

const VISTAS = { INICIO: "inicio", TURNO: "turno", HISTORIAL: "historial", RESUMEN: "resumen" };
const C = { amarillo: "#F5C500", rojo: "#CC2B2B", negro: "#0E0E0E", oscuro: "#181818", medio: "#242424", borde: "#333", texto: "#E8E8E8", dim: "#777" };

export default function App() {
  const [vista, setVista] = useState(VISTAS.INICIO);
  const [turnoActivo, setTurnoActivo] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [historialShared, setHistorialShared] = useState([]);
  const [loadingHist, setLoadingHist] = useState(false);
  const [modoCompartido, setModoCompartido] = useState(false);
  const [bloqueAbierto, setBloqueAbierto] = useState("lobby_ext");
  const [saving, setSaving] = useState(false);
  const [resumenData, setResumenData] = useState(null);

  useEffect(() => {
    (async () => {
      try { const r = await window.storage.get("historial"); if (r?.value) setHistorial(JSON.parse(r.value)); } catch {}
    })();
  }, []);

  const progreso = turnoActivo ? Object.values(turnoActivo.checks).filter(v => v.checked).length : 0;
  const pct = Math.round((progreso / TOTAL_ITEMS) * 100);

  const guardarTurno = useCallback(async (data) => {
    setSaving(true);
    try { await window.storage.set("turno_activo", JSON.stringify(data)); } catch {}
    setSaving(false);
  }, []);

  function iniciarTurno({ fecha, turno, gerente, sucursal }) {
    const nuevo = { id: Date.now(), fecha, turno, gerente, sucursal, checks: initChecks(), obsBloque: {}, obsGeneral: "", horaInicio: horaStr(), horaFin: null };
    setTurnoActivo(nuevo);
    guardarTurno(nuevo);
    setBloqueAbierto("lobby_ext");
    setVista(VISTAS.TURNO);
  }

  function toggleCheck(itemId) {
    setTurnoActivo(prev => {
      const updated = { ...prev, checks: { ...prev.checks, [itemId]: { ...prev.checks[itemId], checked: !prev.checks[itemId].checked } } };
      guardarTurno(updated);
      return updated;
    });
  }

  function setEstado(itemId, val) {
    setTurnoActivo(prev => {
      const updated = { ...prev, checks: { ...prev.checks, [itemId]: { ...prev.checks[itemId], estado: val } } };
      guardarTurno(updated);
      return updated;
    });
  }

  function setObsBloque(bloqueId, val) {
    setTurnoActivo(prev => { const updated = { ...prev, obsBloque: { ...prev.obsBloque, [bloqueId]: val } }; guardarTurno(updated); return updated; });
  }

  function setObsGeneral(val) {
    setTurnoActivo(prev => { const updated = { ...prev, obsGeneral: val }; guardarTurno(updated); return updated; });
  }

  async function cerrarTurno() {
    const terminado = { ...turnoActivo, horaFin: horaStr() };
    const nuevaLista = [terminado, ...historial].slice(0, 60);
    setHistorial(nuevaLista);
    try {
      await window.storage.set("historial", JSON.stringify(nuevaLista));
      if (modoCompartido) await window.storage.set(`turno_${terminado.id}`, JSON.stringify(terminado), true);
      await window.storage.delete("turno_activo");
    } catch {}
    setResumenData(terminado);
    setTurnoActivo(null);
    setVista(VISTAS.RESUMEN);
  }

  async function cargarHistorialShared() {
    setLoadingHist(true);
    try {
      const keys = await window.storage.list("turno_", true);
      const items = await Promise.all((keys?.keys || []).map(async k => { try { const r = await window.storage.get(k, true); return r ? JSON.parse(r.value) : null; } catch { return null; } }));
      setHistorialShared(items.filter(Boolean).sort((a, b) => b.id - a.id).slice(0, 30));
    } catch {}
    setLoadingHist(false);
  }

  return (
    <div style={{ background: C.negro, minHeight: "100vh", fontFamily: "'DM Sans','Segoe UI',sans-serif", color: C.texto }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;500;600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        input,textarea,select{font-family:inherit}
        .bebas{font-family:'Bebas Neue',sans-serif;letter-spacing:1.5px}
        .tap{cursor:pointer;transition:opacity .15s}
        .tap:active{opacity:.7}
        @keyframes su{from{transform:translateY(16px);opacity:0}to{transform:translateY(0);opacity:1}}
        @keyframes fi{from{opacity:0}to{opacity:1}}
        .su{animation:su .28s ease both}
        .fi{animation:fi .2s ease both}
        input[type=checkbox]{appearance:none;width:22px;height:22px;border:2px solid ${C.borde};border-radius:6px;background:${C.medio};cursor:pointer;position:relative;flex-shrink:0;transition:all .2s}
        input[type=checkbox]:checked{background:${C.amarillo};border-color:${C.amarillo}}
        input[type=checkbox]:checked::after{content:'✓';position:absolute;top:-1px;left:4px;font-size:14px;font-weight:900;color:${C.negro}}
        ::-webkit-scrollbar{width:3px;height:3px}
        ::-webkit-scrollbar-thumb{background:${C.borde};border-radius:4px}
      `}</style>

      {vista === VISTAS.INICIO && <PantallaInicio onIniciar={iniciarTurno} historial={historial} onVerHistorial={() => setVista(VISTAS.HISTORIAL)} modoCompartido={modoCompartido} setModoCompartido={setModoCompartido} />}
      {vista === VISTAS.TURNO && turnoActivo && <PantallaTurno turno={turnoActivo} progreso={progreso} pct={pct} bloqueAbierto={bloqueAbierto} setBloqueAbierto={setBloqueAbierto} onToggle={toggleCheck} onEstado={setEstado} onObsBloque={setObsBloque} onObsGeneral={setObsGeneral} onCerrar={cerrarTurno} saving={saving} modoCompartido={modoCompartido} />}
      {vista === VISTAS.HISTORIAL && <PantallaHistorial historial={historial} historialShared={historialShared} loadingHist={loadingHist} onCargarShared={cargarHistorialShared} modoCompartido={modoCompartido} onVolver={() => setVista(VISTAS.INICIO)} />}
      {vista === VISTAS.RESUMEN && resumenData && <PantallaResumen turno={resumenData} onVolver={() => setVista(VISTAS.INICIO)} />}
    </div>
  );
}

function PantallaInicio({ onIniciar, historial, onVerHistorial, modoCompartido, setModoCompartido }) {
  const [fecha, setFecha] = useState(hoyStr());
  const [turno, setTurno] = useState("Mañana");
  const [gerente, setGerente] = useState("");
  const [sucursal, setSucursal] = useState("");
  const [err, setErr] = useState("");

  function handleIniciar() {
    if (!gerente.trim()) { setErr("Ingresá tu nombre"); return; }
    if (!sucursal.trim()) { setErr("Ingresá la sucursal"); return; }
    setErr("");
    onIniciar({ fecha, turno, gerente: gerente.trim(), sucursal: sucursal.trim() });
  }

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", paddingBottom: 60 }}>
      <div style={{ background: `linear-gradient(160deg,${C.rojo} 0%,#8B0000 100%)`, padding: "32px 24px 28px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -20, right: -20, width: 120, height: 120, background: C.amarillo, borderRadius: "50%", opacity: .07 }} />
        <div className="bebas su" style={{ fontSize: 12, color: C.amarillo, letterSpacing: 4, marginBottom: 4 }}>MOSTAZA</div>
        <div className="bebas su" style={{ fontSize: 38, lineHeight: 1, color: "#fff", animationDelay: ".05s" }}>RECORRIDA<br/>DIARIA</div>
        <div className="su" style={{ fontSize: 12, color: "rgba(255,255,255,.55)", marginTop: 8, animationDelay: ".1s" }}>Panel de control · Gerente Asistente</div>
      </div>

      <div style={{ padding: "20px 16px", display: "flex", flexDirection: "column", gap: 12 }}>
        {historial.length > 0 && (
          <div className="su">
            <div style={{ fontSize: 10, color: C.dim, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>Últimas recorridas</div>
            {historial.slice(0, 3).map(t => {
              const ok = Object.values(t.checks).filter(v => v.checked).length;
              const p = Math.round((ok / TOTAL_ITEMS) * 100);
              return (
                <div key={t.id} style={{ background: C.oscuro, border: `1px solid ${C.borde}`, borderRadius: 8, padding: "10px 14px", display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{fechaLabel(t.fecha)} · {t.turno}</div>
                    <div style={{ fontSize: 11, color: C.dim }}>{t.gerente} · {t.sucursal}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="bebas" style={{ fontSize: 22, color: p === 100 ? "#2ecc71" : C.amarillo, lineHeight: 1 }}>{p}%</div>
                    <div style={{ fontSize: 10, color: C.dim }}>{ok}/{TOTAL_ITEMS}</div>
                  </div>
                </div>
              );
            })}
            <button className="tap" onClick={onVerHistorial} style={{ background: "none", border: `1px solid ${C.borde}`, borderRadius: 6, padding: "7px 16px", color: C.dim, fontSize: 12, width: "100%", cursor: "pointer" }}>
              Ver historial completo →
            </button>
          </div>
        )}

        <div className="su" style={{ background: C.oscuro, border: `1px solid ${C.borde}`, borderRadius: 10, padding: 16, display: "flex", flexDirection: "column", gap: 12, animationDelay: ".08s" }}>
          <div className="bebas" style={{ fontSize: 18, color: C.amarillo }}>Nuevo Turno</div>
          <Field label="Fecha"><input type="date" value={fecha} onChange={e => setFecha(e.target.value)} style={inp()} /></Field>
          <Field label="Turno">
            <select value={turno} onChange={e => setTurno(e.target.value)} style={inp()}>
              {["Mañana","Tarde","Noche","Cierre"].map(t => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Tu nombre"><input type="text" placeholder="Nombre del gerente asistente" value={gerente} onChange={e => setGerente(e.target.value)} style={inp()} /></Field>
          <Field label="Sucursal"><input type="text" placeholder="Nombre o número de sucursal" value={sucursal} onChange={e => setSucursal(e.target.value)} style={inp()} /></Field>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: C.medio, borderRadius: 8, padding: "10px 14px" }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 500 }}>Modo equipo</div>
              <div style={{ fontSize: 11, color: C.dim }}>Visible para otros gerentes</div>
            </div>
            <Toggle val={modoCompartido} onChange={setModoCompartido} />
          </div>
          {err && <div style={{ fontSize: 12, color: "#e74c3c", textAlign: "center" }}>{err}</div>}
          <button className="tap" onClick={handleIniciar} style={{ background: C.amarillo, color: C.negro, border: "none", borderRadius: 8, padding: 14, fontFamily: "'Bebas Neue',sans-serif", fontSize: 20, letterSpacing: 2, cursor: "pointer", width: "100%" }}>
            INICIAR RECORRIDA
          </button>
        </div>
      </div>
    </div>
  );
}

function PantallaTurno({ turno, progreso, pct, bloqueAbierto, setBloqueAbierto, onToggle, onEstado, onObsBloque, onObsGeneral, onCerrar, saving, modoCompartido }) {
  const [confirmando, setConfirmando] = useState(false);
  return (
    <div style={{ maxWidth: 480, margin: "0 auto", paddingBottom: 80 }}>
      {/* Header sticky */}
      <div style={{ position: "sticky", top: 0, zIndex: 50, background: C.negro, borderBottom: `1px solid ${C.borde}` }}>
        <div style={{ background: C.rojo, padding: "10px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div className="bebas" style={{ fontSize: 17, color: C.amarillo, lineHeight: 1 }}>RECORRIDA {turno.turno.toUpperCase()}</div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,.65)" }}>{fechaLabel(turno.fecha)} · {turno.sucursal} · {turno.gerente}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div className="bebas" style={{ fontSize: 30, color: pct === 100 ? C.amarillo : "#fff", lineHeight: 1 }}>{pct}%</div>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,.45)" }}>{progreso}/{TOTAL_ITEMS}</div>
          </div>
        </div>
        <div style={{ height: 4, background: C.medio }}>
          <div style={{ height: "100%", background: `linear-gradient(90deg,${C.rojo},${C.amarillo})`, width: pct + "%", transition: "width .4s ease" }} />
        </div>
        {/* Tabs */}
        <div style={{ display: "flex", overflowX: "auto", padding: "8px 10px", gap: 6, scrollbarWidth: "none" }}>
          {BLOQUES.map(b => {
            const tot = b.items.length;
            const ok = b.items.filter(i => turno.checks[i.id]?.checked).length;
            const activo = bloqueAbierto === b.id;
            return (
              <button key={b.id} className="tap" onClick={() => setBloqueAbierto(activo ? null : b.id)}
                style={{ flexShrink: 0, background: activo ? C.amarillo : C.medio, border: `1px solid ${activo ? C.amarillo : C.borde}`, borderRadius: 20, padding: "5px 11px", cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ fontSize: 12 }}>{b.icon}</span>
                <span style={{ fontSize: 10, fontWeight: 600, color: activo ? C.negro : C.texto, whiteSpace: "nowrap" }}>{b.nombre}</span>
                <span style={{ fontSize: 9, color: activo ? C.negro : (ok === tot ? "#2ecc71" : C.dim) }}>{ok}/{tot}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 10 }}>
        {BLOQUES.map(b => (
          <BloqueCard key={b.id} bloque={b} abierto={bloqueAbierto === b.id} checks={turno.checks}
            obs={turno.obsBloque[b.id] || ""} onToggle={onToggle} onEstado={onEstado}
            onObs={v => onObsBloque(b.id, v)} onAbrir={() => setBloqueAbierto(bloqueAbierto === b.id ? null : b.id)} />
        ))}

        <div style={{ background: C.oscuro, border: `1px solid ${C.borde}`, borderRadius: 10, padding: 14 }}>
          <div className="bebas" style={{ fontSize: 14, color: C.amarillo, marginBottom: 8 }}>📝 Observación General</div>
          <textarea value={turno.obsGeneral || ""} onChange={e => onObsGeneral(e.target.value)}
            placeholder="Novedades, incidencias, comunicados para el siguiente turno..."
            style={{ ...inp(), resize: "vertical", minHeight: 72 }} />
        </div>

        {!confirmando ? (
          <button className="tap" onClick={() => setConfirmando(true)}
            style={{ background: pct === 100 ? C.amarillo : C.rojo, color: C.negro, border: "none", borderRadius: 10, padding: 16, fontFamily: "'Bebas Neue',sans-serif", fontSize: 20, letterSpacing: 2, cursor: "pointer", width: "100%" }}>
            {pct === 100 ? "✅ CERRAR TURNO" : `CERRAR TURNO (${pct}% completo)`}
          </button>
        ) : (
          <div style={{ background: C.oscuro, border: `2px solid ${C.rojo}`, borderRadius: 10, padding: 16, textAlign: "center" }}>
            <div style={{ fontSize: 14, marginBottom: 12 }}>¿Confirmás el cierre?<br/><span style={{ color: C.dim, fontSize: 12 }}>Se guardará en el historial</span></div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="tap" onClick={() => setConfirmando(false)} style={{ flex: 1, background: C.medio, border: `1px solid ${C.borde}`, borderRadius: 8, padding: 12, color: C.texto, cursor: "pointer", fontFamily: "'Bebas Neue',sans-serif", fontSize: 15 }}>CANCELAR</button>
              <button className="tap" onClick={onCerrar} style={{ flex: 1, background: C.amarillo, border: "none", borderRadius: 8, padding: 12, color: C.negro, cursor: "pointer", fontFamily: "'Bebas Neue',sans-serif", fontSize: 15 }}>
                {saving ? "GUARDANDO..." : "CONFIRMAR"}
              </button>
            </div>
          </div>
        )}
        {modoCompartido && <div style={{ textAlign: "center", fontSize: 11, color: C.dim }}>🔗 Modo equipo activo</div>}
      </div>
    </div>
  );
}

function BloqueCard({ bloque, abierto, checks, obs, onToggle, onEstado, onObs, onAbrir }) {
  const tot = bloque.items.length;
  const ok = bloque.items.filter(i => checks[i.id]?.checked).length;
  const alertas = bloque.items.filter(i => checks[i.id]?.estado === "alerta").length;
  const males = bloque.items.filter(i => checks[i.id]?.estado === "mal").length;
  const pct = Math.round((ok / tot) * 100);

  return (
    <div style={{ background: C.oscuro, border: `1px solid ${abierto ? C.amarillo + "66" : C.borde}`, borderRadius: 10, overflow: "hidden", transition: "border-color .2s" }}>
      <div className="tap" onClick={onAbrir} style={{ padding: "12px 14px", display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ fontSize: 18 }}>{bloque.icon}</span>
        <div style={{ flex: 1 }}>
          <div className="bebas" style={{ fontSize: 16, color: abierto ? C.amarillo : C.texto }}>{bloque.nombre}</div>
          <div style={{ fontSize: 11, color: C.dim, display: "flex", gap: 8 }}>
            <span>{ok}/{tot}</span>
            {alertas > 0 && <span style={{ color: "#e67e22" }}>⚠️ {alertas}</span>}
            {males > 0 && <span style={{ color: "#e74c3c" }}>❌ {males}</span>}
          </div>
        </div>
        <MiniRing pct={pct} />
        <span style={{ color: C.dim, fontSize: 11 }}>{abierto ? "▲" : "▼"}</span>
      </div>

      {abierto && (
        <div className="fi" style={{ borderTop: `1px solid ${C.borde}` }}>
          {bloque.items.map((item, idx) => {
            const c = checks[item.id] || { checked: false, estado: "" };
            return (
              <div key={item.id} style={{ padding: "10px 14px", borderBottom: idx < bloque.items.length - 1 ? `1px solid ${C.borde}` : "none", display: "grid", gridTemplateColumns: "28px 1fr auto", gap: 10, alignItems: "start", background: c.checked ? "rgba(245,197,0,.04)" : "transparent" }}>
                <div style={{ paddingTop: 1 }}>
                  <input type="checkbox" checked={c.checked} onChange={() => onToggle(item.id)} />
                </div>
                <div>
                  <div style={{ fontSize: 13.5, color: c.checked ? C.dim : C.texto, textDecoration: c.checked ? "line-through" : "none", lineHeight: 1.4 }}>{item.texto}</div>
                  {item.nota && <div style={{ fontSize: 11, color: C.dim, fontStyle: "italic", marginTop: 2 }}>{item.nota}</div>}
                </div>
                <select value={c.estado} onChange={e => onEstado(item.id, e.target.value)}
                  style={{ background: C.medio, border: `1px solid ${C.borde}`, borderRadius: 5, padding: "3px 4px", fontSize: 11, color: C.texto, cursor: "pointer" }}>
                  {estadoOpts.map(o => <option key={o.val} value={o.val}>{o.label}</option>)}
                </select>
              </div>
            );
          })}
          <div style={{ padding: "10px 14px", background: "rgba(245,197,0,.025)", borderTop: `1px solid ${C.borde}` }}>
            <div style={{ fontSize: 10, color: C.amarillo, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, marginBottom: 5 }}>Observaciones</div>
            <textarea value={obs} onChange={e => onObs(e.target.value)} placeholder={`Notas de ${bloque.nombre.toLowerCase()}...`}
              style={{ ...inp(), resize: "vertical", minHeight: 36, fontSize: 12 }} />
          </div>
        </div>
      )}
    </div>
  );
}

function PantallaResumen({ turno, onVolver }) {
  const ok = Object.values(turno.checks).filter(v => v.checked).length;
  const pct = Math.round((ok / TOTAL_ITEMS) * 100);
  const alertas = Object.values(turno.checks).filter(v => v.estado === "alerta").length;
  const males = Object.values(turno.checks).filter(v => v.estado === "mal").length;

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", padding: "24px 16px 60px" }}>
      <div className="su" style={{ background: pct === 100 ? "linear-gradient(135deg,#1a4a1a,#0d2d0d)" : "linear-gradient(135deg,#1a0a0a,#3d1010)", borderRadius: 14, padding: "28px 24px", textAlign: "center", marginBottom: 16, border: `1px solid ${pct === 100 ? "#2ecc7155" : C.rojo + "44"}` }}>
        <div style={{ fontSize: 46, marginBottom: 8 }}>{pct === 100 ? "✅" : "📋"}</div>
        <div className="bebas" style={{ fontSize: 42, color: pct === 100 ? "#2ecc71" : C.amarillo, lineHeight: 1 }}>{pct}%</div>
        <div className="bebas" style={{ fontSize: 18, color: "#fff", marginTop: 4 }}>TURNO {turno.turno.toUpperCase()} CERRADO</div>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,.45)", marginTop: 6 }}>{fechaLabel(turno.fecha)} · {turno.sucursal} · {turno.horaInicio} → {turno.horaFin}</div>
      </div>

      <div className="su" style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 14, animationDelay: ".06s" }}>
        {[{ label: "Completados", val: ok, color: "#2ecc71" }, { label: "Alertas", val: alertas, color: "#e67e22" }, { label: "Problemas", val: males, color: "#e74c3c" }].map(s => (
          <div key={s.label} style={{ background: C.oscuro, border: `1px solid ${C.borde}`, borderRadius: 10, padding: "14px 8px", textAlign: "center" }}>
            <div className="bebas" style={{ fontSize: 32, color: s.color, lineHeight: 1 }}>{s.val}</div>
            <div style={{ fontSize: 10, color: C.dim, marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div className="su" style={{ background: C.oscuro, border: `1px solid ${C.borde}`, borderRadius: 10, overflow: "hidden", marginBottom: 14, animationDelay: ".1s" }}>
        <div className="bebas" style={{ padding: "10px 14px", fontSize: 14, color: C.amarillo, borderBottom: `1px solid ${C.borde}` }}>Resumen por área</div>
        {BLOQUES.map((b, i) => {
          const bOk = b.items.filter(it => turno.checks[it.id]?.checked).length;
          const bPct = Math.round((bOk / b.items.length) * 100);
          return (
            <div key={b.id} style={{ padding: "10px 14px", borderBottom: i < BLOQUES.length - 1 ? `1px solid ${C.borde}` : "none", display: "flex", alignItems: "center", gap: 10 }}>
              <span>{b.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13 }}>{b.nombre}</div>
                <div style={{ height: 3, background: C.medio, borderRadius: 2, marginTop: 4, overflow: "hidden" }}>
                  <div style={{ height: "100%", background: bPct === 100 ? "#2ecc71" : C.amarillo, width: bPct + "%", borderRadius: 2 }} />
                </div>
              </div>
              <div className="bebas" style={{ fontSize: 15, color: bPct === 100 ? "#2ecc71" : C.texto }}>{bOk}/{b.items.length}</div>
            </div>
          );
        })}
      </div>

      {turno.obsGeneral && (
        <div className="su" style={{ background: C.oscuro, border: `1px solid ${C.borde}`, borderRadius: 10, padding: 14, marginBottom: 14, animationDelay: ".14s" }}>
          <div className="bebas" style={{ fontSize: 13, color: C.amarillo, marginBottom: 6 }}>Observación general</div>
          <div style={{ fontSize: 13, color: C.texto, lineHeight: 1.5 }}>{turno.obsGeneral}</div>
        </div>
      )}

      <button className="tap" onClick={onVolver} style={{ background: C.amarillo, color: C.negro, border: "none", borderRadius: 10, padding: 16, fontFamily: "'Bebas Neue',sans-serif", fontSize: 20, letterSpacing: 2, cursor: "pointer", width: "100%" }}>
        ← VOLVER AL INICIO
      </button>
    </div>
  );
}

function PantallaHistorial({ historial, historialShared, loadingHist, onCargarShared, modoCompartido, onVolver }) {
  const [tab, setTab] = useState("propio");
  const lista = tab === "propio" ? historial : historialShared;

  return (
    <div style={{ maxWidth: 480, margin: "0 auto", paddingBottom: 60 }}>
      <div style={{ background: C.rojo, padding: "14px 16px", display: "flex", alignItems: "center", gap: 12 }}>
        <button className="tap" onClick={onVolver} style={{ background: "none", border: "none", color: C.amarillo, fontSize: 20, cursor: "pointer" }}>←</button>
        <div className="bebas" style={{ fontSize: 20, color: C.amarillo }}>Historial de Recorridas</div>
      </div>
      <div style={{ display: "flex", background: C.oscuro, borderBottom: `1px solid ${C.borde}` }}>
        {[["propio","Mis recorridas"],["equipo","Equipo"]].map(([k,l]) => (
          <button key={k} className="tap" onClick={() => { setTab(k); if (k === "equipo") onCargarShared(); }}
            style={{ flex: 1, background: "none", border: "none", padding: 12, cursor: "pointer", fontFamily: "'Bebas Neue',sans-serif", fontSize: 14, color: tab === k ? C.amarillo : C.dim, borderBottom: `2px solid ${tab === k ? C.amarillo : "transparent"}`, letterSpacing: 1 }}>
            {l}
          </button>
        ))}
      </div>
      <div style={{ padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8 }}>
        {loadingHist && <div style={{ textAlign: "center", color: C.dim, padding: 24 }}>Cargando...</div>}
        {!loadingHist && lista.length === 0 && (
          <div style={{ textAlign: "center", color: C.dim, padding: 40, fontSize: 13 }}>
            {tab === "equipo" && !modoCompartido ? "Activá el modo equipo para ver recorridas compartidas" : "No hay recorridas guardadas aún"}
          </div>
        )}
        {lista.map(t => {
          const ok = Object.values(t.checks).filter(v => v.checked).length;
          const p = Math.round((ok / TOTAL_ITEMS) * 100);
          const al = Object.values(t.checks).filter(v => v.estado === "alerta").length;
          const ma = Object.values(t.checks).filter(v => v.estado === "mal").length;
          return (
            <div key={t.id} style={{ background: C.oscuro, border: `1px solid ${C.borde}`, borderRadius: 10, padding: "12px 14px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{fechaLabel(t.fecha)} · <span style={{ color: C.amarillo }}>{t.turno}</span></div>
                  <div style={{ fontSize: 11, color: C.dim }}>{t.gerente} · {t.sucursal}</div>
                  {t.horaFin && <div style={{ fontSize: 10, color: C.dim }}>{t.horaInicio} → {t.horaFin}</div>}
                </div>
                <div className="bebas" style={{ fontSize: 28, color: p === 100 ? "#2ecc71" : C.amarillo }}>{p}%</div>
              </div>
              <div style={{ height: 3, background: C.medio, borderRadius: 2, marginBottom: 6, overflow: "hidden" }}>
                <div style={{ height: "100%", background: p === 100 ? "#2ecc71" : `linear-gradient(90deg,${C.rojo},${C.amarillo})`, width: p + "%", borderRadius: 2 }} />
              </div>
              <div style={{ display: "flex", gap: 12, fontSize: 11, color: C.dim }}>
                <span>✅ {ok}/{TOTAL_ITEMS}</span>
                {al > 0 && <span style={{ color: "#e67e22" }}>⚠️ {al}</span>}
                {ma > 0 && <span style={{ color: "#e74c3c" }}>❌ {ma}</span>}
              </div>
              {t.obsGeneral && <div style={{ marginTop: 8, fontSize: 12, color: C.dim, fontStyle: "italic", borderTop: `1px solid ${C.borde}`, paddingTop: 6 }}>{t.obsGeneral}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Utils ──
function Field({ label, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label style={{ fontSize: 10, fontWeight: 600, color: C.dim, textTransform: "uppercase", letterSpacing: 1 }}>{label}</label>
      {children}
    </div>
  );
}

function inp() {
  return { background: C.medio, border: `1px solid ${C.borde}`, borderRadius: 7, padding: "9px 12px", fontSize: 14, color: C.texto, width: "100%", outline: "none" };
}

function Toggle({ val, onChange }) {
  return (
    <div className="tap" onClick={() => onChange(!val)} style={{ width: 44, height: 24, background: val ? C.amarillo : C.medio, borderRadius: 12, position: "relative", cursor: "pointer", transition: "background .2s", flexShrink: 0, border: `1px solid ${val ? C.amarillo : C.borde}` }}>
      <div style={{ position: "absolute", top: 2, left: val ? 22 : 2, width: 18, height: 18, background: val ? C.negro : C.dim, borderRadius: "50%", transition: "left .2s" }} />
    </div>
  );
}

function MiniRing({ pct }) {
  const r = 13, stroke = 3, circ = 2 * Math.PI * r, dash = (pct / 100) * circ;
  return (
    <svg width={32} height={32} viewBox="0 0 32 32" style={{ flexShrink: 0 }}>
      <circle cx={16} cy={16} r={r} fill="none" stroke={C.medio} strokeWidth={stroke} />
      <circle cx={16} cy={16} r={r} fill="none" stroke={pct === 100 ? "#2ecc71" : C.amarillo} strokeWidth={stroke}
        strokeDasharray={`${dash} ${circ - dash}`} strokeDashoffset={circ / 4} strokeLinecap="round" style={{ transition: "stroke-dasharray .4s ease" }} />
      <text x={16} y={20} textAnchor="middle" fontSize={8} fill={C.texto} fontFamily="'Bebas Neue',sans-serif">{pct}</text>
    </svg>
  );
}
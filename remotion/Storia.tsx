import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { BloccoParola, ConFont, misuraTitolo, Piastrella, RigaTitolo, SfondoVariabile, Spunta, stileBarlow } from "./comuni";
import { ANTON } from "./font";
import { Animazione, COLORI, StoriaSpec } from "./tipi";

// Storia 1080x1920, 12 s. Contenuto tra y 200 e y 1700, margini 90px.
export const STORIA_FPS = 30;
export const STORIA_FRAME = 12 * STORIA_FPS;
const M = 90;
const LARG = 1080 - 2 * M;
const s = (sec: number) => Math.round(sec * STORIA_FPS);

const avanza = (frame: number, da: number, durata = 14) =>
  interpolate(frame, [da, da + durata], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });

const Stile = React.createContext<Animazione>("sale");

// Elemento che entra al frame "da" con lo stile di animazione della storia.
const Entra: React.FC<{ da: number; children: React.ReactNode; style?: React.CSSProperties; esce?: number }> = ({ da, children, style, esce }) => {
  const f = useCurrentFrame();
  const stile = React.useContext(Stile);
  const p = avanza(f, da, stile === "tendina" ? 18 : 14);
  const fuori = esce !== undefined ? 1 - avanza(f, esce, 10) : 1;
  let extra: React.CSSProperties = {};
  if (stile === "sale" || stile === "parola") extra = { transform: `translateY(${(1 - p) * 50}px)` };
  if (stile === "zoom") extra = { transform: `scale(${1 + (1 - p) * 0.18})`, transformOrigin: "left center" };
  if (stile === "tendina") extra = { clipPath: `inset(-20% ${(1 - p) * 100}% -20% 0)` };
  return <div style={{ opacity: (stile === "tendina" ? Math.min(1, p * 3) : p) * fuori, ...extra, ...style }}>{children}</div>;
};

const Header: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: M, top: 200, display: "flex", gap: 30, opacity: avanza(f, 0, 12) }}>
      <Piastrella lato={104} />
      <div>
        <div style={{ fontFamily: ANTON, fontSize: 60, color: COLORI.bianco, lineHeight: 1.1 }}>FITCLICK</div>
        <div style={{ ...stileBarlow(32, 600, COLORI.verdeTesto), marginTop: 2 }}>GESTIONALE PT IN CLOUD</div>
      </div>
    </div>
  );
};

const Kicker: React.FC<{ testo: string; da: number; centro?: boolean }> = ({ testo, da, centro }) => {
  const f = useCurrentFrame();
  const barra = avanza(f, da + 6, 16);
  return (
    <Entra da={da}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: centro ? "center" : "flex-start" }}>
        <div style={{ ...stileBarlow(40, 600, COLORI.secondari), textTransform: "uppercase" }}>{testo}</div>
        <div style={{ width: 110 * barra, height: 8, borderRadius: 4, background: COLORI.verdeTesto, marginTop: 18 }} />
      </div>
    </Entra>
  );
};

const Titolo: React.FC<{ spec: StoriaSpec; da: number; max?: number; centro?: boolean; esce?: number }> = ({ spec, da, max = 150, centro, esce }) => {
  const stile = React.useContext(Stile);
  const f = useCurrentFrame();
  const size = misuraTitolo(spec.titolo, LARG, max);
  const fuori = esce !== undefined ? 1 - avanza(f, esce, 10) : 1;
  let k = 0;
  return (
    <div style={{ fontFamily: ANTON, fontSize: size, lineHeight: 1.04, textTransform: "uppercase", textAlign: centro ? "center" : "left", opacity: fuori }}>
      {spec.titolo.map((r, i) =>
        stile === "parola" ? (
          // parola per parola
          <div key={i}>
            {r.split(" ").map((p, j) => {
              const t = da + (k++) * 5;
              const q = avanza(f, t, 8);
              return (
                <span key={j} style={{ display: "inline-block", opacity: q, transform: `translateY(${(1 - q) * 30}px)`, marginRight: "0.22em" }}>
                  <RigaTitolo testo={p} paroleVerdi={spec.paroleVerdi} />
                </span>
              );
            })}
          </div>
        ) : (
          <Entra key={i} da={da + i * 7}>
            <RigaTitolo testo={r} paroleVerdi={spec.paroleVerdi} />
          </Entra>
        ),
      )}
    </div>
  );
};

const durataTitolo = (spec: StoriaSpec, stile: Animazione) =>
  stile === "parola" ? spec.titolo.join(" ").split(" ").length * 5 + 10 : spec.titolo.length * 7 + 14;

const Cta: React.FC<{ testo: string; da: number; testuale?: boolean; sotto?: string }> = ({ testo, da, testuale, sotto = "fitclick.info" }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sp = spring({ frame: f - da, fps, config: { damping: 12, stiffness: 140 } });
  const pulsa = f > da + 20 ? 1 + 0.025 * Math.sin((f - da) / 6) : 1;
  if (testuale) {
    return (
      <div style={{ position: "absolute", left: M, right: M, top: 1480, opacity: avanza(f, da) }}>
        <div style={{ fontFamily: ANTON, fontSize: 70, color: COLORI.verdeTesto }}>{testo} →</div>
        <div style={{ height: 6, width: `${avanza(f, da + 6, 20) * 100}%`, background: COLORI.verdeTesto, borderRadius: 3, marginTop: 6 }} />
        <div style={{ ...stileBarlow(40, 700, COLORI.bianco), marginTop: 20 }}>{sotto}</div>
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", left: M, right: M, top: 1460 }}>
      <div
        style={{
          height: 120,
          borderRadius: 60,
          background: COLORI.verdeSuperfici,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: ANTON,
          fontSize: 62,
          color: COLORI.bianco,
          transform: `scale(${sp * pulsa})`,
          opacity: Math.min(1, sp * 1.5),
        }}
      >
        {testo}
      </div>
      <div style={{ ...stileBarlow(40, 700, COLORI.bianco), textAlign: "center", marginTop: 26, opacity: avanza(f, da + 10) }}>{sotto}</div>
    </div>
  );
};

const Cerchio: React.FC = () => (
  <div
    style={{
      width: 64,
      height: 64,
      borderRadius: "50%",
      border: `3px solid ${COLORI.verdeTesto}`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    }}
  >
    <Spunta ok size={30} />
  </div>
);

const Righe: React.FC<{ righe: string[]; da: number; size?: number; colore?: string; centro?: boolean }> = ({ righe, da, size = 46, colore = COLORI.bianco, centro }) => (
  <>
    {righe.slice(0, 3).map((r, i) => (
      <Entra key={i} da={da + i * 8}>
        <div style={{ ...stileBarlow(size, 500, colore), marginTop: i === 0 ? 40 : 6, textAlign: centro ? "center" : "left" }}>{r}</div>
      </Entra>
    ))}
  </>
);

const Nota: React.FC<{ testo: string; da: number; centro?: boolean }> = ({ testo, da, centro }) =>
  testo ? (
    <Entra da={da}>
      <div style={{ ...stileBarlow(48, 700, COLORI.verdeTesto), marginTop: 40, textAlign: centro ? "center" : "left" }}>{testo}</div>
    </Entra>
  ) : null;

const Blocco: React.FC<{ top: number; children: React.ReactNode; centro?: boolean }> = ({ top, children, centro }) => (
  <div style={{ position: "absolute", left: M, top, width: LARG, display: "flex", flexDirection: "column", alignItems: centro ? "center" : "stretch" }}>
    {children}
  </div>
);

type Corpo = React.FC<{ spec: StoriaSpec; stile: Animazione }>;

const Centered: Corpo = ({ spec, stile }) => {
  const tTesto = 16 + durataTitolo(spec, stile);
  return (
    <>
      <Blocco top={560}>
        <Kicker testo={spec.kicker} da={8} />
        <div style={{ marginTop: 34 }}>
          <Titolo spec={spec} da={16} />
        </div>
        <Righe righe={spec.testo} da={tTesto} />
        <Nota testo={spec.nota} da={tTesto + 28} />
      </Blocco>
      <Cta testo={spec.cta} da={s(6.2)} />
    </>
  );
};

const Lista: Corpo = ({ spec, stile }) => {
  const tTesto = 16 + durataTitolo(spec, stile);
  return (
    <>
      <Blocco top={430}>
        <Kicker testo={spec.kicker} da={8} />
        <div style={{ marginTop: 34 }}>
          <Titolo spec={spec} da={16} max={130} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 26, marginTop: 44 }}>
          {spec.righe.slice(0, 3).map((r, i) => (
            <Entra key={i} da={tTesto + i * 12}>
              <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
                <Cerchio />
                <div>
                  <div style={{ fontFamily: ANTON, fontSize: 40, color: COLORI.verdeTesto, lineHeight: 1.1 }}>{r.titolo}</div>
                  <div style={{ ...stileBarlow(34, 500, COLORI.descrizioni) }}>{r.descrizione}</div>
                </div>
              </div>
            </Entra>
          ))}
        </div>
        <Nota testo={spec.nota} da={tTesto + 40} />
      </Blocco>
      <Cta testo={spec.cta} da={s(6.6)} />
    </>
  );
};

// "Una domanda veloce": molto nero, testo a sinistra, CTA testuale.
const Minimal: Corpo = ({ spec, stile }) => {
  const tTesto = 20 + durataTitolo(spec, stile);
  return (
    <>
      <Blocco top={600}>
        <Kicker testo={spec.kicker} da={10} />
        <div style={{ marginTop: 40 }}>
          <Titolo spec={spec} da={20} max={120} />
        </div>
        <Righe righe={spec.testo} da={tTesto} size={44} colore={COLORI.descrizioni} />
        <Nota testo={spec.nota} da={tTesto + 30} />
      </Blocco>
      <Cta testo={spec.cta} da={s(6.4)} testuale />
    </>
  );
};

// Parola chiave bianca su blocco verde che "scoppia" al centro.
const Parola: Corpo = ({ spec, stile }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tParola = 16 + durataTitolo(spec, stile) + 4;
  const sp = spring({ frame: f - tParola, fps, config: { damping: 10, stiffness: 160 } });
  return (
    <>
      <Blocco top={520} centro>
        <Kicker testo={spec.kicker} da={8} centro />
        <div style={{ marginTop: 34 }}>
          <Titolo spec={spec} da={16} max={120} centro />
        </div>
        <div style={{ marginTop: 40, transform: `scale(${sp})`, opacity: Math.min(1, sp * 2) }}>
          <BloccoParola testo={spec.parolaChiave} size={Math.min(150, Math.round(LARG / Math.max(4, spec.parolaChiave.length * 0.62)))} />
        </div>
        <Righe righe={spec.testo} da={tParola + 18} size={44} centro />
        <Nota testo={spec.nota} da={tParola + 40} centro />
      </Blocco>
      <Cta testo={spec.cta} da={s(7)} />
    </>
  );
};

// Domanda grande al centro, poi lascia spazio alla risposta.
const Domanda: Corpo = ({ spec }) => {
  const f = useCurrentFrame();
  const tCambio = s(4.2);
  const sale = avanza(f, tCambio, 18);
  return (
    <>
      <div style={{ position: "absolute", left: M, width: LARG, top: interpolate(sale, [0, 1], [720, 430]) }}>
        <Kicker testo={spec.kicker} da={8} />
        <div style={{ marginTop: 34, transform: `scale(${1 - sale * 0.35})`, transformOrigin: "left top" }}>
          <Titolo spec={spec} da={16} max={150} />
        </div>
      </div>
      <Blocco top={900}>
        <div style={{ height: 6, width: 160 * avanza(f, tCambio + 10, 14), background: COLORI.verdeTesto, borderRadius: 3 }} />
        <Righe righe={spec.testo} da={tCambio + 16} size={50} />
        <Nota testo={spec.nota} da={tCambio + 46} />
      </Blocco>
      <Cta testo={spec.cta} da={s(8.6)} />
    </>
  );
};

// Prima (grigio, crocette) -> con FitClick (verde, spunte).
const PrimaDopo: Corpo = ({ spec }) => {
  const f = useCurrentFrame();
  const c = spec.confronto ?? { colonnaPrima: "Prima", righe: [] };
  const tCambio = s(4.6);
  const tendina = avanza(f, tCambio, 16);
  const scena = (dopo: boolean) => (
    <div style={{ position: "absolute", inset: 0 }}>
      <Blocco top={500}>
        <Entra da={dopo ? tCambio : 10}>
          <div
            style={{
              display: "inline-block",
              fontFamily: ANTON,
              fontSize: 46,
              padding: "6px 22px",
              borderRadius: 12,
              background: dopo ? COLORI.verdeSuperfici : "#1c2622",
              color: dopo ? COLORI.bianco : COLORI.secondari,
              textTransform: "uppercase",
            }}
          >
            {dopo ? "Con FitClick" : c.colonnaPrima}
          </div>
        </Entra>
        <div style={{ marginTop: 34 }}>{dopo ? <Titolo spec={spec} da={tCambio + 6} max={130} /> : null}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 30, marginTop: dopo ? 40 : 10 }}>
          {c.righe.slice(0, 3).map((r, i) => (
            <Entra key={i} da={(dopo ? tCambio + 26 : 22) + i * 10}>
              <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
                <Spunta ok={dopo} size={46} />
                <div style={{ ...stileBarlow(48, dopo ? 600 : 500, dopo ? COLORI.bianco : COLORI.secondari), textDecoration: dopo ? "none" : "line-through" }}>
                  {dopo ? r.conFitclick : r.prima}
                </div>
              </div>
            </Entra>
          ))}
        </div>
        {dopo && <Nota testo={spec.nota} da={tCambio + 60} />}
      </Blocco>
    </div>
  );
  return (
    <>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - tendina }}>{scena(false)}</div>
      <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 ${(1 - tendina) * 100}% 0 0)` }}>{scena(true)}</div>
      <Cta testo={spec.cta} da={s(8.8)} />
    </>
  );
};


// "Dentro l'app": schermata vera nel telefono che scorre piano, a sinistra 3 righe brevi.
const TEL = { x: 520, y: 790, w: 470, h: 640 };
const App: Corpo = ({ spec, stile }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sc = spec.schermata ?? { file: "app/app-clienti.png", da: 0, a: 0.3 };
  const tTel = 16 + durataTitolo(spec, stile);
  const entra = spring({ frame: f - tTel, fps, config: { damping: 16, stiffness: 90 } });
  const largImg = TEL.w - 24;
  const altImg = largImg * (2532 / 1170);
  const finestra = TEL.h - 24;
  const corsa = interpolate(f, [s(3), s(11)], [sc.da, sc.a], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const top = Math.min(corsa * altImg, altImg - finestra);
  return (
    <>
      <Blocco top={400}>
        <Kicker testo={spec.kicker} da={8} />
        <div style={{ marginTop: 30 }}>
          <Titolo spec={spec} da={16} max={96} />
        </div>
      </Blocco>
      <div
        style={{
          position: "absolute",
          left: TEL.x,
          top: TEL.y + (1 - entra) * 260,
          width: TEL.w,
          height: TEL.h,
          borderRadius: 56,
          background: "#1b2420",
          padding: 12,
          opacity: Math.min(1, entra * 1.4),
          boxShadow: "0 30px 80px rgba(0,0,0,0.6), 0 0 0 3px #2c3a33",
        }}
      >
        <div style={{ width: largImg, height: finestra, borderRadius: 44, overflow: "hidden", position: "relative", background: "#000" }}>
          <Img src={staticFile(sc.file)} style={{ position: "absolute", left: 0, top: -top, width: largImg, height: altImg }} />
        </div>
      </div>
      <div style={{ position: "absolute", left: M, top: TEL.y + 40, width: TEL.x - M - 30, display: "flex", flexDirection: "column", gap: 34 }}>
        {spec.testo.slice(0, 3).map((r, i) => (
          <Entra key={i} da={tTel + 18 + i * 14}>
            <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
              <div style={{ marginTop: 6 }}>
                <Spunta ok size={36} />
              </div>
              <div style={{ ...stileBarlow(42, 600, COLORI.bianco), lineHeight: 1.12 }}>{r}</div>
            </div>
          </Entra>
        ))}
        <Nota testo={spec.nota} da={tTel + 70} />
      </div>
      <Cta testo={spec.cta} da={s(8.6)} />
    </>
  );
};

// Chat col cliente: i messaggi arrivano uno alla volta, poi la risposta di FitClick.
const Puntini: React.FC<{ t: number }> = ({ t }) => (
  <div style={{ display: "flex", gap: 10, padding: "26px 30px", background: "#1c2622", borderRadius: 34, width: "fit-content" }}>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{ width: 16, height: 16, borderRadius: 8, background: COLORI.secondari, opacity: 0.4 + 0.6 * Math.abs(Math.sin(t / 5 + i)) }} />
    ))}
  </div>
);

const Chat: Corpo = ({ spec, stile }) => {
  const f = useCurrentFrame();
  const msg = (spec.messaggi ?? []).slice(0, 3);
  const passo = s(1.25);
  const inizio = s(0.9);
  const tCambio = s(5.8);
  const va = avanza(f, tCambio, 16);
  const tTitolo = tCambio + 24;
  const tTesto = tTitolo + durataTitolo(spec, stile);
  return (
    <>
      <div style={{ position: "absolute", left: M, width: LARG, top: 440 - va * 120, opacity: 1 - va }}>
        <Kicker testo={spec.kicker} da={6} />
        <div style={{ marginTop: 40, background: COLORI.card, border: "2px solid #1c2622", borderRadius: 40, padding: "30px 34px 40px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, paddingBottom: 24, borderBottom: "2px solid #1c2622" }}>
            <div style={{ width: 76, height: 76, borderRadius: 38, background: "#24312b", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: ANTON, fontSize: 38, color: COLORI.secondari }}>C</div>
            <div>
              <div style={{ ...stileBarlow(40, 700, COLORI.bianco) }}>Cliente</div>
              <div style={{ ...stileBarlow(28, 500, COLORI.verdeTesto) }}>online</div>
            </div>
          </div>
          <div style={{ ...stileBarlow(28, 600, COLORI.secondari), textAlign: "center", margin: "22px 0 10px" }}>{spec.ora ? `Oggi, ${spec.ora}` : "Oggi"}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18, minHeight: 360 }}>
            {msg.map((m, i) => {
              const tArriva = inizio + i * passo + s(0.55);
              const scrive = f >= inizio + i * passo && f < tArriva;
              const p = avanza(f, tArriva, 10);
              const pt = m.da === "pt";
              if (f < inizio + i * passo) return null;
              return (
                <div key={i} style={{ display: "flex", justifyContent: pt ? "flex-end" : "flex-start" }}>
                  {scrive ? (
                    <Puntini t={f} />
                  ) : (
                    <div
                      style={{
                        maxWidth: "82%",
                        padding: "22px 30px",
                        borderRadius: 34,
                        borderBottomLeftRadius: pt ? 34 : 8,
                        borderBottomRightRadius: pt ? 8 : 34,
                        background: pt ? COLORI.verdeSuperfici : "#1c2622",
                        ...stileBarlow(42, 500, COLORI.bianco),
                        lineHeight: 1.15,
                        opacity: p,
                        transform: `translateY(${(1 - p) * 20}px) scale(${0.9 + p * 0.1})`,
                        transformOrigin: pt ? "right bottom" : "left bottom",
                      }}
                    >
                      {m.testo}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {f >= tCambio + 14 && (
        <Blocco top={600}>
          <Entra da={tCambio + 16}>
            <div style={{ display: "inline-block", fontFamily: ANTON, fontSize: 46, padding: "6px 22px", borderRadius: 12, background: COLORI.verdeSuperfici, color: COLORI.bianco, textTransform: "uppercase" }}>
              Con FitClick
            </div>
          </Entra>
          <div style={{ marginTop: 34 }}>
            <Titolo spec={spec} da={tTitolo} max={130} />
          </div>
          <Righe righe={spec.testo} da={tTesto} />
          <Nota testo={spec.nota} da={tTesto + 26} />
        </Blocco>
      )}
      <Cta testo={spec.cta} da={s(9.2)} />
    </>
  );
};

// Sondaggio: domanda + 3 risposte numerate, si risponde in DM col numero.
const Sondaggio: Corpo = ({ spec, stile }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tOpz = 16 + durataTitolo(spec, stile) + 6;
  return (
    <>
      <Blocco top={460}>
        <Kicker testo={spec.kicker} da={8} />
        <div style={{ marginTop: 34 }}>
          <Titolo spec={spec} da={16} max={120} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24, marginTop: 50 }}>
          {(spec.opzioni ?? []).slice(0, 3).map((o, i) => {
            const sp = spring({ frame: f - (tOpz + i * 12), fps, config: { damping: 13, stiffness: 150 } });
            return (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 28,
                  padding: "18px 24px",
                  borderRadius: 30,
                  background: COLORI.card,
                  border: "2px solid #1f2b25",
                  opacity: Math.min(1, sp * 1.5),
                  transform: `translateX(${(1 - sp) * -80}px)`,
                }}
              >
                <div style={{ width: 92, height: 92, borderRadius: 24, background: COLORI.verdeSuperfici, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: ANTON, fontSize: 58, color: COLORI.bianco, flexShrink: 0 }}>
                  {i + 1}
                </div>
                <div style={{ ...stileBarlow(46, 600, COLORI.bianco) }}>{o}</div>
              </div>
            );
          })}
        </div>
      </Blocco>
      <Cta testo={spec.cta} da={s(7.4)} testuale sotto={spec.nota || "Scrivimi solo il numero"} />
    </>
  );
};

// Anteprima del reel del giorno: il reel vero in una cornice, poi "guarda il reel".
const RC = { w: 606, h: 1077 };
const ReelAnteprima: Corpo = ({ spec }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sp = spring({ frame: f - 4, fps, config: { damping: 18, stiffness: 100 } });
  const pill = avanza(f, 14, 12);
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: (1080 - RC.w) / 2,
          top: 350,
          width: RC.w,
          height: RC.h,
          borderRadius: 40,
          overflow: "hidden",
          background: "#000",
          border: `4px solid ${COLORI.verdeSuperfici}`,
          transform: `scale(${0.85 + 0.15 * sp})`,
          opacity: Math.min(1, sp * 1.4),
          boxShadow: "0 30px 90px rgba(0,0,0,0.7)",
        }}
      >
        {spec.video ? <OffthreadVideo src={spec.video} volume={0.9} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 322, display: "flex", justifyContent: "center", opacity: pill, transform: `translateY(${(1 - pill) * 20}px)` }}>
        <div style={{ fontFamily: ANTON, fontSize: 44, padding: "8px 28px", borderRadius: 14, background: COLORI.verdeSuperfici, color: COLORI.bianco, textTransform: "uppercase" }}>
          {spec.kicker || "Nuovo reel"}
        </div>
      </div>
      <Cta testo={spec.cta} da={s(7.6)} sotto={spec.nota || "Lo trovi nel profilo"} />
    </>
  );
};

const LAYOUT: Record<StoriaSpec["layout"], Corpo> = {
  centered: Centered,
  list: Lista,
  minimal: Minimal,
  parola: Parola,
  domanda: Domanda,
  primadopo: PrimaDopo,
  app: App,
  chat: Chat,
  sondaggio: Sondaggio,
  reel: ReelAnteprima,
};

export const Storia: React.FC<{ spec: StoriaSpec }> = ({ spec }) => {
  const f = useCurrentFrame();
  const Corpo = LAYOUT[spec.layout] ?? Centered;
  const stile = spec.animazione ?? "sale";
  const cambio = spec.layout === "domanda" ? s(4.2) : spec.layout === "primadopo" ? s(4.6) : spec.layout === "chat" ? s(5.8) : 16 + durataTitolo(spec, stile);
  const tCta = { centered: 6.2, list: 6.6, minimal: 6.4, parola: 7, domanda: 8.6, primadopo: 8.8, app: 8.6, chat: 9.2, sondaggio: 7.4, reel: 7.6 }[spec.layout] ?? 6.2;
  const suoni = spec.layout !== "reel"; // nel reel c'è già l'audio di Dario
  return (
    <ConFont>
      <Stile.Provider value={stile}>
        <AbsoluteFill style={{ background: COLORI.fondo, overflow: "hidden" }}>
          <SfondoVariabile tipo={spec.sfondo} w={1080} h={1920} t={f} />
          <Header />
          <Corpo spec={spec} stile={stile} />
          {suoni && (
            <>
              <Sequence from={12}>
                <Audio src={staticFile("suoni/whoosh.mp3")} volume={0.45} />
              </Sequence>
              <Sequence from={cambio - 2}>
                <Audio src={staticFile("suoni/whoosh-piccolo.mp3")} volume={0.32} />
              </Sequence>
            </>
          )}
          <Sequence from={s(tCta)}>
            <Audio src={staticFile("suoni/pop.mp3")} volume={suoni ? 0.5 : 0.25} />
          </Sequence>
        </AbsoluteFill>
      </Stile.Provider>
    </ConFont>
  );
};

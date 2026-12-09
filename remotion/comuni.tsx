import React, { useEffect, useState } from "react";
import { continueRender, delayRender, Img, staticFile } from "remotion";
import { caricaFont, ANTON, BARLOW } from "./font";
import { COLORI } from "./tipi";

// Aspetta i font prima di disegnare (altrimenti il primo frame esce col font di sistema).
export const ConFont: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [handle] = useState(() => delayRender("font"));
  const [pronto, setPronto] = useState(false);
  useEffect(() => {
    caricaFont()
      .then(() => {
        setPronto(true);
        continueRender(handle);
      })
      .catch((e) => {
        console.error(e);
        continueRender(handle);
      });
  }, [handle]);
  return pronto ? <>{children}</> : null;
};

// Dimensione del titolo Anton in base alla riga più lunga (Anton maiuscolo ≈ 0.5 em per carattere).
export const misuraTitolo = (righe: string[], larghezza: number, max: number, min = 60) => {
  const lung = Math.max(...righe.map((r) => r.length), 1);
  return Math.round(Math.max(min, Math.min(max, larghezza / (lung * 0.5))));
};

const pulisci = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

// Una riga di titolo con le parole verdi colorate.
export const RigaTitolo: React.FC<{ testo: string; paroleVerdi: string[] }> = ({ testo, paroleVerdi }) => {
  const verdi = new Set(paroleVerdi.flatMap((p) => p.split(/\s+/)).map(pulisci));
  const parole = testo.split(" ");
  return (
    <>
      {parole.map((p, i) => (
        <span key={i} style={{ color: verdi.has(pulisci(p)) ? COLORI.verdeTesto : COLORI.bianco }}>
          {p}
          {i < parole.length - 1 ? " " : ""}
        </span>
      ))}
    </>
  );
};

export const Piastrella: React.FC<{ lato: number; raggio?: number }> = ({ lato, raggio }) => (
  <Img
    src={staticFile("logo.png")}
    style={{ width: lato, height: lato, borderRadius: raggio ?? lato * 0.22, display: "block" }}
  />
);

// Wordmark "FIT" bianco + "CLICK" verde.
export const Wordmark: React.FC<{ size: number }> = ({ size }) => (
  <span style={{ fontFamily: ANTON, fontSize: size, letterSpacing: 1, lineHeight: 1 }}>
    <span style={{ color: COLORI.bianco }}>FIT</span>
    <span style={{ color: COLORI.verdeTesto }}>CLICK</span>
  </span>
);

export const stileBarlow = (size: number, peso: 500 | 600 | 700, colore: string): React.CSSProperties => ({
  fontFamily: BARLOW,
  fontWeight: peso,
  fontSize: size,
  color: colore,
  lineHeight: 1.18,
});

// Sfondi a rotazione. "t" = tempo in frame (0 per i post statici).
export const SfondoVariabile: React.FC<{ tipo: string; w: number; h: number; t?: number }> = ({ tipo, w, h, t = 0 }) => {
  const respiro = 1 + 0.05 * Math.sin(t / 22);
  const deriva = t * 0.15;
  const alone = (x: number, y: number, d: number, alfa = "38") => (
    <div
      style={{
        position: "absolute",
        width: d,
        height: d,
        left: x - d / 2,
        top: y - d / 2,
        borderRadius: "50%",
        transform: `scale(${respiro})`,
        background: `radial-gradient(circle, ${COLORI.verdeSuperfici}${alfa} 0%, ${COLORI.verdeSuperfici}00 70%)`,
      }}
    />
  );
  if (tipo === "alone-basso") return alone(w * 0.25 + deriva, h * 0.92, w * 1.1, "40");
  if (tipo === "griglia")
    return (
      <>
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `linear-gradient(${COLORI.verdeTesto}14 2px, transparent 2px), linear-gradient(90deg, ${COLORI.verdeTesto}14 2px, transparent 2px)`,
            backgroundSize: "90px 90px",
            backgroundPosition: `${deriva}px ${deriva}px`,
            maskImage: "radial-gradient(ellipse at 80% 30%, black 0%, transparent 65%)",
            WebkitMaskImage: "radial-gradient(ellipse at 80% 30%, black 0%, transparent 65%)",
          }}
        />
        {alone(w * 0.85, h * 0.3, w * 0.7, "22")}
      </>
    );
  if (tipo === "diagonale")
    return (
      <div
        style={{
          position: "absolute",
          width: w * 0.5,
          height: h * 1.6,
          right: -w * 0.18 - deriva * 0.5,
          top: -h * 0.3,
          transform: "rotate(18deg)",
          background: `linear-gradient(90deg, ${COLORI.verdeSuperfici}00, ${COLORI.verdeSuperfici}30 50%, ${COLORI.verdeSuperfici}00)`,
        }}
      />
    );
  if (tipo === "cornice")
    return (
      <>
        <div style={{ position: "absolute", inset: 34, border: `2px solid ${COLORI.verdeTesto}40`, borderRadius: 28 }} />
        <div style={{ position: "absolute", left: 34, top: 34, width: 120, height: 6, background: COLORI.verdeTesto }} />
        {alone(w * 0.9, h * 0.15, w * 0.6, "26")}
      </>
    );
  return alone(w * 0.95 - deriva, h * 0.42, w * 0.85);
};

// Blocco verde pieno con una parola bianca (parola chiave).
export const BloccoParola: React.FC<{ testo: string; size: number }> = ({ testo, size }) => (
  <span
    style={{
      display: "inline-block",
      background: COLORI.verdeSuperfici,
      color: COLORI.bianco,
      fontFamily: "Anton",
      fontSize: size,
      lineHeight: 1.1,
      padding: `${size * 0.08}px ${size * 0.22}px ${size * 0.04}px`,
      borderRadius: size * 0.12,
      textTransform: "uppercase",
    }}
  >
    {testo}
  </span>
);

export const Spunta: React.FC<{ ok: boolean; size?: number }> = ({ ok, size = 30 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    {ok ? (
      <path d="M4 12.5l5 5L20 6.5" fill="none" stroke={COLORI.verdeTesto} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M6 6l12 12M18 6L6 18" fill="none" stroke={COLORI.secondari} strokeWidth="3" strokeLinecap="round" />
    )}
  </svg>
);

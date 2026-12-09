import React from "react";
import { AbsoluteFill } from "remotion";
import {
  BloccoParola,
  ConFont,
  misuraTitolo,
  Piastrella,
  RigaTitolo,
  SfondoVariabile,
  Spunta,
  stileBarlow,
  Wordmark,
} from "./comuni";
import { ANTON } from "./font";
import { COLORI, PostSpec } from "./tipi";

// Post 1080x1350. Titolo e logo dentro la fascia y 135-1215, margini 72px.
const M = 72;
const LARG = 1080 - 2 * M;

const Titolo: React.FC<{ spec: PostSpec; larghezza: number; max: number; altezza: number; centro?: boolean }> = ({
  spec,
  larghezza,
  max,
  altezza,
  centro,
}) => {
  const size = Math.min(misuraTitolo(spec.titolo, larghezza, max), Math.floor(altezza / (spec.titolo.length * 1.04)));
  return (
    <div style={{ fontFamily: ANTON, fontSize: size, lineHeight: 1.04, textTransform: "uppercase", textAlign: centro ? "center" : "left" }}>
      {spec.titolo.map((r, i) => (
        <div key={i}>
          <RigaTitolo testo={r} paroleVerdi={spec.paroleVerdi} />
        </div>
      ))}
    </div>
  );
};

const Kicker: React.FC<{ testo: string; centro?: boolean }> = ({ testo, centro }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: centro ? "center" : "flex-start" }}>
    <div style={{ ...stileBarlow(34, 600, COLORI.secondari), textTransform: "uppercase", letterSpacing: 1 }}>{testo}</div>
    <div style={{ width: 96, height: 7, borderRadius: 4, background: COLORI.verdeTesto, marginTop: 14 }} />
  </div>
);

const BarraCta: React.FC<{ cta: string }> = ({ cta }) => (
  <div
    style={{
      position: "absolute",
      left: M,
      right: M,
      top: 1085,
      height: 120,
      borderRadius: 24,
      background: COLORI.verdeSuperfici,
      display: "flex",
      alignItems: "center",
      padding: "0 28px",
      gap: 24,
    }}
  >
    <Piastrella lato={78} />
    <div style={{ fontFamily: ANTON, fontSize: 52, color: COLORI.bianco, flex: 1, lineHeight: 1 }}>{cta}</div>
    <div style={{ ...stileBarlow(34, 700, COLORI.bianco) }}>FITCLICK.INFO</div>
  </div>
);

const Numero: React.FC<{ n: number; size?: number }> = ({ n, size = 64 }) => (
  <div style={{ fontFamily: ANTON, fontSize: size, color: COLORI.verdeTesto, lineHeight: 1, minWidth: size * 1.15 }}>
    {String(n).padStart(2, "0")}
  </div>
);

const Colonna: React.FC<{ children: React.ReactNode; gap?: number; centro?: boolean }> = ({ children, gap = 34, centro }) => (
  <div
    style={{
      position: "absolute",
      left: M,
      width: LARG,
      top: 240,
      height: 1060 - 240,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: centro ? "center" : "stretch",
      textAlign: centro ? "center" : "left",
      gap,
    }}
  >
    {children}
  </div>
);

const Numbered: React.FC<{ spec: PostSpec }> = ({ spec }) => (
  <Colonna>
    <div>
      <Kicker testo={spec.kicker} />
      <div style={{ marginTop: 24 }}>
        <Titolo spec={spec} larghezza={LARG} max={112} altezza={300} />
      </div>
      {spec.sottotitolo && <div style={{ ...stileBarlow(36, 500, COLORI.descrizioni), marginTop: 16 }}>{spec.sottotitolo}</div>}
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {spec.voci.slice(0, 3).map((v, i) => (
        <div
          key={i}
          style={{
            background: COLORI.card,
            border: `2px solid ${COLORI.verdeSuperfici}55`,
            borderRadius: 20,
            padding: "16px 26px",
            display: "flex",
            alignItems: "center",
            gap: 22,
          }}
        >
          <Numero n={i + 1} size={56} />
          <div>
            <div style={{ fontFamily: ANTON, fontSize: 34, color: COLORI.bianco, lineHeight: 1.05 }}>{v.titolo}</div>
            <div style={{ ...stileBarlow(28, 500, COLORI.descrizioni) }}>{v.descrizione}</div>
          </div>
        </div>
      ))}
    </div>
  </Colonna>
);

const Hero: React.FC<{ spec: PostSpec }> = ({ spec }) => {
  const colSx = 520;
  return (
    <div style={{ position: "absolute", left: M, right: M, top: 240, height: 820, display: "flex", alignItems: "center", gap: 40 }}>
      <div style={{ width: colSx }}>
        <Kicker testo={spec.kicker} />
        <div style={{ marginTop: 26 }}>
          <Titolo spec={spec} larghezza={colSx} max={112} altezza={440} />
        </div>
        <div style={{ ...stileBarlow(36, 500, COLORI.descrizioni), marginTop: 22 }}>{spec.sottotitolo}</div>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 34, borderLeft: `3px solid ${COLORI.verdeTesto}`, paddingLeft: 30 }}>
        {spec.voci.slice(0, 3).map((v, i) => (
          <div key={i}>
            <Numero n={i + 1} size={54} />
            <div style={{ fontFamily: ANTON, fontSize: 32, color: COLORI.bianco, marginTop: 8, lineHeight: 1.05 }}>{v.titolo}</div>
            <div style={{ ...stileBarlow(27, 500, COLORI.descrizioni), marginTop: 4 }}>{v.descrizione}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const Compare: React.FC<{ spec: PostSpec }> = ({ spec }) => {
  const c = spec.confronto ?? { colonnaPrima: "Excel + WhatsApp", righe: [] };
  const col = (LARG - 24) / 2;
  return (
    <Colonna>
      <div>
        <Kicker testo={spec.kicker} />
        <div style={{ marginTop: 24 }}>
          <Titolo spec={spec} larghezza={LARG} max={104} altezza={290} />
        </div>
      </div>
      <div style={{ display: "flex", gap: 24 }}>
        {[false, true].map((fc) => (
          <div
            key={String(fc)}
            style={{
              width: col,
              borderRadius: 22,
              background: fc ? COLORI.verdeSuperfici + "22" : COLORI.card,
              border: `2px solid ${fc ? COLORI.verdeTesto : "#1c2622"}`,
              padding: "22px 24px",
            }}
          >
            <div style={{ fontFamily: ANTON, fontSize: 36, color: fc ? COLORI.verdeTesto : COLORI.secondari, marginBottom: 6, textTransform: "uppercase" }}>
              {fc ? "FitClick" : c.colonnaPrima}
            </div>
            {c.righe.slice(0, 4).map((r, i) => (
              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 12, marginTop: 14 }}>
                <div style={{ marginTop: 4 }}>
                  <Spunta ok={fc} />
                </div>
                <div style={{ ...stileBarlow(29, fc ? 600 : 500, fc ? COLORI.bianco : COLORI.descrizioni) }}>{fc ? r.conFitclick : r.prima}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Colonna>
  );
};

// Una domanda enorme, la risposta sotto con un filetto verde.
const Domanda: React.FC<{ spec: PostSpec }> = ({ spec }) => (
  <Colonna gap={44}>
    <Kicker testo={spec.kicker} />
    <Titolo spec={spec} larghezza={LARG} max={130} altezza={420} />
    <div style={{ display: "flex", gap: 20 }}>
      <div style={{ width: 10, borderRadius: 5, background: COLORI.verdeTesto, flexShrink: 0 }} />
      <div style={{ ...stileBarlow(42, 600, COLORI.bianco) }}>{spec.sottotitolo}</div>
    </div>
  </Colonna>
);

// Frase manifesto centrata con la parola chiave su blocco verde.
const Manifesto: React.FC<{ spec: PostSpec }> = ({ spec }) => (
  <Colonna centro gap={36}>
    <Kicker testo={spec.kicker} centro />
    <Titolo spec={spec} larghezza={LARG} max={104} altezza={330} centro />
    {spec.parolaChiave && <BloccoParola testo={spec.parolaChiave} size={92} />}
    <div style={{ ...stileBarlow(38, 500, COLORI.descrizioni), maxWidth: 820 }}>{spec.sottotitolo}</div>
  </Colonna>
);

// Lista di controllo: spunte su quadrati verdi, niente numeri.
const Checklist: React.FC<{ spec: PostSpec }> = ({ spec }) => (
  <Colonna gap={40}>
    <div>
      <Kicker testo={spec.kicker} />
      <div style={{ marginTop: 24 }}>
        <Titolo spec={spec} larghezza={LARG} max={108} altezza={320} />
      </div>
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 26, borderTop: `2px solid ${COLORI.verdeTesto}55`, paddingTop: 30 }}>
      {spec.voci.slice(0, 3).map((v, i) => (
        <div key={i} style={{ display: "flex", gap: 22, alignItems: "flex-start" }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 14,
              background: COLORI.verdeSuperfici,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24">
              <path d="M4 12.5l5 5L20 6.5" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <div style={{ fontFamily: ANTON, fontSize: 36, color: COLORI.bianco, lineHeight: 1.05 }}>{v.titolo}</div>
            <div style={{ ...stileBarlow(29, 500, COLORI.descrizioni) }}>{v.descrizione}</div>
          </div>
        </div>
      ))}
    </div>
  </Colonna>
);

const LAYOUT: Record<PostSpec["layout"], React.FC<{ spec: PostSpec }>> = {
  numbered: Numbered,
  hero: Hero,
  compare: Compare,
  domanda: Domanda,
  manifesto: Manifesto,
  checklist: Checklist,
};

export const Post: React.FC<{ spec: PostSpec }> = ({ spec }) => {
  const Corpo = LAYOUT[spec.layout] ?? Numbered;
  return (
    <ConFont>
      <AbsoluteFill style={{ background: COLORI.fondo, overflow: "hidden" }}>
        <SfondoVariabile tipo={spec.sfondo} w={1080} h={1350} />
        <div style={{ position: "absolute", left: M, top: 140 }}>
          <Wordmark size={54} />
        </div>
        <Corpo spec={spec} />
        <BarraCta cta={spec.cta} />
      </AbsoluteFill>
    </ConFont>
  );
};

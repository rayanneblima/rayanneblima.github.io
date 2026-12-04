"use client";

/**
 * Loading de abertura: os badges de tecnologia da Hero são "agentes" que
 * constroem a página. Cada elemento com [data-build] recebe uma caixa de
 * seleção com rótulo e é revelado (caixa ou texto embaralhado). No fim,
 * cada agente pousa no lugar do seu badge ([data-agent-home]) e vira ele.
 *
 * O <head> (layout) põe html.build antes da primeira pintura, só na home e
 * sem prefers-reduced-motion. Sem essa classe nada é escondido e este
 * componente não anima.
 */

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";

export type TagSide = "left" | "right";
export interface AgentTag {
  label: string;
  color: string;
  /** Cor do texto do balão; escolhida para contraste de 4,5:1 com `color`. */
  ink: string;
  side: TagSide;
}

/* Seta + balão: o mesmo desenho no enxame e no badge parado. No enxame (decorative) o texto vem
   do CSS (::before), porque é cópia decorativa e passa por fades que não são conteúdo. */
export function TagBubble({ label, color, ink, side, decorative = false }: AgentTag & { decorative?: boolean }) {
  const isRight = side === "right";
  return (
    <div className={isRight ? "flex flex-row-reverse items-start" : undefined}>
      <svg
        width="14"
        height="17"
        viewBox="0 0 14 17"
        fill="none"
        style={isRight ? { transform: "scaleX(-1)" } : undefined}
        aria-hidden="true"
      >
        <path
          d="M0.5 0.5L13 9.5H5.5L3 16.5L0.5 0.5Z"
          fill={color}
          stroke="rgba(255,255,255,0.3)"
          strokeWidth="0.6"
          strokeLinejoin="round"
        />
      </svg>
      <div
        className={`${isRight ? "mr-2 mt-1" : "ml-2.5 -mt-1"} w-max rounded-full px-3 py-1.5 shadow-lg backdrop-blur-sm`}
        style={{ backgroundColor: color, boxShadow: `0 4px 20px ${color}40` }}
      >
        {decorative ? (
          <span className="build-text whitespace-nowrap text-xs font-semibold leading-none tracking-wide" style={{ color: ink }} data-text={label} />
        ) : (
          <span className="whitespace-nowrap text-xs font-semibold leading-none tracking-wide" style={{ color: ink }}>
            {label}
          </span>
        )}
      </div>
    </div>
  );
}

declare global {
  interface Window {
    __rbBuild?: boolean;
  }
}

interface Agent {
  el: HTMLDivElement;
  body: HTMLDivElement; // filho que inclina; o el só translada
  tag: AgentTag;
  ox: number; // distância da ponta da seta até a borda esquerda do elemento
  x: number; y: number; vx: number; vy: number;
  tx: number; ty: number; hx: number; hy: number;
  r: number; ph: number; w: number; tilt: number;
  busy: boolean;
  home: HTMLElement | null; // badge onde pousa (null = sai pela borda)
}

interface Job {
  el: HTMLElement;
  box: { x: number; y: number; w: number; h: number }; // posição no documento, lida uma vez
  crew: Agent[];
  phase: 0 | 1;
  t: number;
  dur: number;
  deco: HTMLElement[];
  reveal: ((p: number) => void) | null;
  restore: (() => void) | null;
}

function rand(a: number, b: number) { return a + Math.random() * (b - a); }
function now() { return performance.now(); }
function ease(p: number) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
function textNodes(el: HTMLElement) {
  const out: Text[] = [];
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) out.push(w.currentNode as Text);
  return out;
}

export function AgentBuild({ tags }: { tags: AgentTag[] }) {
  const t = useTranslations("hero.build");
  const swarmRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const agentRefs = useRef<(HTMLDivElement | null)[]>([]);
  const doneRef = useRef<HTMLElement>(null);
  const totalRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const swarm = swarmRef.current, layer = layerRef.current, intro = introRef.current, hud = hudRef.current;
    if (!root.classList.contains("build") || !swarm || !layer || !intro || !hud) {
      root.classList.remove("build");
      return;
    }
    window.__rbBuild = true;

    const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-build]"));
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => { timers.push(window.setTimeout(fn, ms)); };
    let raf = 0, running = true, done = 0, finished = false, landing = false, landStart = 0, swapped = false;
    let queue: HTMLElement[] = [], jobs: Job[] = [];
    const startedAt = now();
    const vw = () => window.innerWidth, vh = () => window.innerHeight;

    if (totalRef.current) totalRef.current.textContent = String(targets.length);
    hud.hidden = false;

    /* Agentes: os badges renderizados pelo React, posicionados pela ponta da seta.
       Nascem num anel em volta do logo, cada um com um atraso pequeno (CSS). */
    const cx = vw() / 2, cy = vh() / 2;
    const agents: Agent[] = tags.map((tag, i) => {
      const el = agentRefs.current[i]!;
      const ang = (i / tags.length) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(ang) * 92, y = cy + Math.sin(ang) * 64;
      return {
        el, body: el.firstElementChild as HTMLDivElement, tag,
        ox: tag.side === "right" ? el.offsetWidth : 0,
        x, y, vx: 0, vy: 0, tx: x, ty: y, hx: x, hy: y,
        r: rand(10, 22), ph: rand(0, 6.28), w: rand(0.5, 0.9), tilt: 0,
        busy: false, home: null,
      };
    });

    /* Mola criticamente amortecida, por tempo: o mesmo movimento a 60 ou 120 Hz. */
    function moveAgents(dt: number) {
      const s = now() / 1000;
      for (const a of agents) {
        if (!a.busy) {
          a.tx = a.hx + Math.cos(s * a.w + a.ph) * a.r;
          a.ty = a.hy + Math.sin(s * a.w * 1.3 + a.ph) * a.r * 0.7;
        }
        const w = landing ? 7.5 : a.busy ? 11 : 4.5;
        let left = dt / 1000;
        while (left > 0) { // passos de no máximo 8 ms
          const h = Math.min(left, 0.008);
          a.vx += (w * w * (a.tx - a.x) - 2 * w * a.vx) * h;
          a.vy += (w * w * (a.ty - a.y) - 2 * w * a.vy) * h;
          a.x += a.vx * h; a.y += a.vy * h;
          left -= h;
        }
        const want = landing ? 0 : Math.max(-7, Math.min(7, a.vx * 0.01));
        a.tilt += (want - a.tilt) * Math.min(1, dt / 90);
        a.el.style.transform = `translate3d(${(a.x - a.ox).toFixed(2)}px,${a.y.toFixed(2)}px,0)`;
        a.body.style.transform = `rotate(${a.tilt.toFixed(2)}deg)`;
      }
    }
    const freeAgents = (n: number) => agents.filter((a) => !a.busy).slice(0, n);

    /* Revelação por texto embaralhado, guiada pelo mesmo progresso do arrasto.
       Os glifos saem do próprio texto (largura parecida) e a caixa fica travada no
       tamanho original, para nada em volta se mexer (CLS). */
    function scramble(el: HTMLElement, box: Job["box"]) {
      const nodes = textNodes(el), orig = nodes.map((n) => n.data);
      const glyphs = orig.join("").replace(/\s/g, "") || "#";
      const st = el.style, prev = [st.width, st.height, st.boxSizing, st.whiteSpace];
      const lineH = parseFloat(getComputedStyle(el).lineHeight) || box.h;
      st.boxSizing = "border-box"; st.width = `${box.w}px`; st.height = `${box.h}px`;
      // Texto de uma linha não pode quebrar: no inline-block, a 2ª linha desce a baseline e empurra tudo.
      if (box.h < lineH * 1.6) st.whiteSpace = "nowrap";
      const restore = () => {
        el.classList.remove("glitch");
        nodes.forEach((n, i) => { n.data = orig[i]; });
        [st.width, st.height, st.boxSizing, st.whiteSpace] = prev;
      };
      el.classList.add("glitch");
      let lastSwap = 0;
      const step = (p: number) => {
        if (p >= 1) { restore(); return; }
        const tt = now();
        if (tt - lastSwap < 45) return; // troca de glifo a ~22 fps: legível, sem tremedeira
        lastSwap = tt;
        nodes.forEach((n, i) => {
          const s = orig[i], cut = Math.floor(s.length * p);
          let out = s.slice(0, cut);
          for (let j = cut; j < s.length; j++) out += /\s/.test(s[j]) ? s[j] : glyphs[(Math.random() * glyphs.length) | 0];
          n.data = out;
        });
      };
      return { step, restore };
    }

    function decorate(el: HTMLElement, r: { left: number; top: number; width: number; height: number; bottom: number }) {
      const sx = window.scrollX, sy = window.scrollY, made: HTMLElement[] = [];
      const sel = document.createElement("div");
      sel.className = "build-sel";
      sel.style.cssText = `left:${r.left + sx - 4}px;top:${r.top + sy - 4}px;width:${r.width + 8}px;height:${r.height + 8}px`;
      sel.innerHTML = "<i></i><i></i><i></i><i></i>";
      const label = el.getAttribute("data-label");
      if (label) { const b = document.createElement("b"); b.className = "build-text"; b.dataset.text = label; sel.appendChild(b); }
      layer!.appendChild(sel); made.push(sel);
      if (el.tagName === "H1" || el.getAttribute("data-label") === "cta · 2") {
        const v = document.createElement("div");
        v.className = "build-guide v";
        v.style.cssText = `left:${r.left + sx - 18}px;top:${r.top + sy - 40}px;height:${r.height + 100}px`;
        const h = document.createElement("div");
        h.className = "build-guide h";
        h.style.cssText = `left:${Math.max(0, r.left + sx - 60)}px;top:${r.bottom + sy + 10}px;width:${Math.min(r.width + 120, vw())}px`;
        layer!.append(v, h); made.push(v, h);
      }
      return made;
    }
    function clear(nodes: HTMLElement[], delay: number) {
      later(() => {
        nodes.forEach((n) => n.classList.add("out"));
        later(() => nodes.forEach((n) => n.remove()), 600);
      }, delay);
    }

    function markBuilt(el: HTMLElement) {
      if (el.classList.contains("is-built")) return;
      el.classList.remove("is-building");
      el.classList.add("is-built");
      done++;
      if (doneRef.current) doneRef.current.textContent = String(done);
      if (barRef.current) barRef.current.style.width = `${((done / targets.length) * 100).toFixed(1)}%`;
      if (done >= targets.length) finish();
    }

    function startJob(el: HTMLElement) {
      const r = el.getBoundingClientRect();
      const offscreen = r.width === 0 || r.bottom < -40 || r.top > vh() + 40;
      if (offscreen) { markBuilt(el); return; }
      const crew = freeAgents(el.getAttribute("data-build") === "scramble" ? 2 : 1);
      if (!crew.length) { queue.unshift(el); return; }
      crew.forEach((a) => { a.busy = true; });
      const box = { x: r.left + window.scrollX, y: r.top + window.scrollY, w: r.width, h: r.height };
      jobs.push({ el, box, crew, phase: 0, t: now(), dur: 0, deco: [], reveal: null, restore: null });
    }

    function stepJob(j: Job) {
      const lead = j.crew[0], mode = j.el.getAttribute("data-build");
      const left = j.box.x - window.scrollX, top = j.box.y - window.scrollY;
      const r = { left, top, width: j.box.w, height: j.box.h, bottom: top + j.box.h };
      if (j.phase === 0) { // voar até o canto superior esquerdo
        lead.tx = r.left - 2; lead.ty = r.top - 2;
        if (Math.hypot(lead.x - lead.tx, lead.y - lead.ty) < 14 || now() - j.t > 900) {
          j.phase = 1; j.t = now(); j.deco = decorate(j.el, r);
          j.el.classList.add("is-building");
          const speed = Math.min(1.5, 1 + queue.length * 0.08);
          j.dur = (mode === "scramble" ? 660 : 500) / speed;
          if (mode === "scramble") {
            const s = scramble(j.el, j.box);
            j.reveal = s.step; j.restore = s.restore;
          }
        }
      } else { // arrastar até o canto oposto enquanto revela
        const raw = Math.min(1, (now() - j.t) / j.dur), p = ease(raw);
        lead.tx = r.left + r.width * p;
        lead.ty = r.top + r.height * p;
        j.reveal?.(raw);
        if (raw >= 1) {
          markBuilt(j.el);
          clear(j.deco, 160);
          j.crew.forEach((a) => {
            a.busy = false;
            a.hx = Math.min(vw() - 120, Math.max(60, a.x + rand(-70, 70)));
            a.hy = Math.min(vh() - 60, Math.max(70, a.y + rand(-50, 50)));
          });
          return true;
        }
      }
      for (let i = 1; i < j.crew.length; i++) { // seguidores em trilha
        j.crew[i].tx = lead.x - i * 22;
        j.crew[i].ty = lead.y + i * 30;
      }
      return false;
    }

    /* Pouso: cada agente segue o próprio badge (que também flutua) e, quando todos chegam,
       a troca é feita no mesmo pixel. Sem badge visível (mobile), sai pela borda. */
    function land() {
      if (landing) return;
      landing = true; landStart = now();
      agents.forEach((a, i) => {
        const home = document.querySelector<HTMLElement>(`[data-agent-home="${CSS.escape(a.tag.label)}"] > div`);
        const r = home?.getBoundingClientRect();
        a.busy = true;
        if (home && r && r.width > 0 && r.bottom > 0 && r.top < vh()) {
          a.home = null;
          later(() => { a.home = home; }, i * 45); // decolagens escalonadas
        } else {
          a.tx = a.x < vw() / 2 ? -260 : vw() + 260;
          a.ty = a.y + rand(-40, 40);
          a.el.classList.add("leaving");
        }
      });
    }
    function checkLanded() {
      if (!landing || swapped) return;
      const elapsed = now() - landStart;
      const settled = agents.every((a) => a.el.classList.contains("leaving")
        || (a.home !== null && Math.hypot(a.x - a.tx, a.y - a.ty) < 1.5 && Math.hypot(a.vx, a.vy) < 30));
      if ((elapsed > 450 && settled) || elapsed > 1300) {
        swapped = true;
        swarm!.style.display = "block"; // segura o enxame visível para o crossfade
        root.classList.remove("build");
        swarm!.classList.add("out");
        later(() => { running = false; swarm!.style.display = "none"; }, 300);
      }
    }

    function finish() {
      if (finished) return;
      finished = true;
      const secs = ((now() - startedAt) / 1000).toFixed(1);
      const lang = root.lang || "pt-BR";
      if (statusRef.current) {
        statusRef.current.textContent = (statusRef.current.dataset.finished || "")
          .replace("{agents}", String(agents.length))
          .replace("{secs}", Number(secs).toLocaleString(lang));
      }
      if (skipRef.current) skipRef.current.hidden = true;
      later(land, 300);
      later(() => hud!.classList.add("out"), 2600);
      later(() => { hud!.hidden = true; }, 3100);
    }

    function skip() {
      jobs.forEach((j) => { j.restore?.(); j.crew.forEach((a) => { a.busy = false; }); });
      queue = []; jobs = [];
      layer!.querySelectorAll(".build-sel, .build-guide").forEach((n) => n.classList.add("out"));
      later(() => { layer!.innerHTML = ""; }, 500);
      targets.forEach(markBuilt);
    }

    let last = now();
    function loop() {
      const tt = now(), dt = Math.min(64, tt - last);
      last = tt;
      // Leituras de layout primeiro, escritas depois: nada de layout forçado no meio do quadro.
      while (queue.length && freeAgents(1).length) startJob(queue.shift()!);
      if (landing) {
        for (const a of agents) {
          if (!a.home) continue;
          const r = a.home.getBoundingClientRect();
          a.tx = a.tag.side === "right" ? r.right : r.left;
          a.ty = r.top;
        }
      }
      jobs = jobs.filter((j) => !stepJob(j));
      moveAgents(dt);
      checkLanded();
      if (running) raf = window.requestAnimationFrame(loop);
    }
    raf = window.requestAnimationFrame(loop);

    later(() => { // o logo sai e os agentes se abrem numa elipse, um de cada vez
      intro.classList.add("out");
      const rx = Math.min(vw() * 0.36, 560), ry = Math.min(vh() * 0.32, 300);
      agents.forEach((a, i) => {
        later(() => {
          const ang = (i / agents.length) * Math.PI * 2 - Math.PI / 2 + rand(-0.2, 0.2);
          a.hx = cx + Math.cos(ang) * rx;
          a.hy = cy + Math.sin(ang) * ry;
        }, i * 55);
      });
    }, 750);
    later(() => {
      queue = targets.slice().sort((a, b) => {
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        return ra.top - rb.top || ra.left - rb.left;
      });
    }, 1150);

    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !finished) skip(); };
    const skipBtn = skipRef.current;
    document.addEventListener("keydown", onKey);
    skipBtn?.addEventListener("click", skip);

    return () => {
      running = false;
      window.cancelAnimationFrame(raf);
      timers.forEach(window.clearTimeout);
      document.removeEventListener("keydown", onKey);
      skipBtn?.removeEventListener("click", skip);
      jobs.forEach((j) => j.restore?.());
      layer.innerHTML = "";
      // Desmontou no meio (Strict Mode em dev): volta ao estado inicial para a próxima montagem.
      if (!finished) {
        targets.forEach((el) => el.classList.remove("is-building", "is-built"));
        intro.classList.remove("out");
      } else {
        root.classList.remove("build");
      }
    };
  }, [tags]);

  return (
    <>
      <div ref={swarmRef} className="build-swarm" aria-hidden="true">
        {tags.map((tag, i) => (
          <div key={tag.label} ref={(el) => { agentRefs.current[i] = el; }} className="build-agent">
            <div className="build-agent-body" style={{ animationDelay: `${0.12 + i * 0.06}s` }}>
              <TagBubble {...tag} decorative />
            </div>
          </div>
        ))}
      </div>
      <div ref={layerRef} className="build-layer" aria-hidden="true" />
      <div ref={introRef} className="build-intro" aria-hidden="true">
        <img src="/images/logo-icon.webp" alt="" width={56} height={56} />
      </div>
      <div ref={hudRef} className="build-hud" role="status" hidden>
        <span className="build-hud-dots" aria-hidden="true">
          {tags.slice(0, 5).map((tag) => <i key={tag.label} style={{ background: tag.color }} />)}
        </span>
        <span ref={statusRef} data-finished={t.raw("finished") as string}>
          <b>{tags.length}</b> {t("agents")} · <b ref={doneRef}>0</b>/<span ref={totalRef}>0</span> {t("layers")}
        </span>
        <span className="build-hud-bar" aria-hidden="true"><i ref={barRef} /></span>
        <button ref={skipRef} type="button" className="build-hud-btn">{t("skip")}</button>
      </div>
    </>
  );
}

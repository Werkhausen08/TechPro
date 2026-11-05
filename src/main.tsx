import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { GameView } from "./types";
import "./styles.css";

import { SITE_NAME as BRAND } from "./config";
function Icon({
  name,
  className = "",
}: {
  name:
    "spark" | "arrow" | "check" | "eye" | "share" | "bolt" | "clock" | "target";
  className?: string;
}) {
  const paths = {
    spark: "m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z",
    arrow: "M5 12h14m-6-6 6 6-6 6",
    check: "m5 12 4 4L19 6",
    eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
    share: "M12 16V3m-5 5 5-5 5 5M5 14v6h14v-6",
    bolt: "m13 2-9 12h7l-1 8 10-12h-7l1-8Z",
    clock: "M12 8v4l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
    target:
      "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  };
  return (
    <svg
      className={className}
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
function HowTo() {
  return (
    <section id="como-jogar" className="how section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">SEU PRÓXIMO RITUAL DIÁRIO</span>
          <h2>Poucas pistas. Muitas teorias.</h2>
        </div>
        <span className="muted">Sem cadastro. Só sua memória.</span>
      </div>
      <div className="steps">
        {[
          [
            "01",
            "Leia nas entrelinhas",
            "Comece com uma pista. Cada nova dica deixa o anime um pouco mais perto.",
            "eye",
          ],
          [
            "02",
            "Arrisque seu palpite",
            "Errou ou pediu outra pista? Uma oportunidade é usada. Você tem até cinco.",
            "target",
          ],
          [
            "03",
            "Compartilhe a conquista",
            "Acerte antes para somar mais pontos. Mostre seu resultado sem dar spoilers.",
            "share",
          ],
        ].map(([n, title, text, icon]) => (
          <article key={n}>
            <div className="step-top">
              <Icon name={icon as "eye"} />
              <span>{n}</span>
            </div>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </div>
      <details className="rules">
        <summary>Ver todas as regras e a pontuação</summary>
        <div>
          <p>
            A primeira pista já está aberta. Envie uma resposta ou revele a
            seguinte: uma resposta errada e uma revelação voluntária consomem a
            mesma oportunidade. Depois da quinta pista, um último erro encerra a
            partida.
          </p>
          <p>
            Acertar com 1, 2, 3, 4 ou 5 pistas vale 100, 80, 60, 40 ou 20
            pontos. Respostas vazias não contam. Um erro após a quinta pista
            vale zero. Maiúsculas, acentos e espaços extras são ignorados; só
            nomes e variações cadastrados são aceitos.
          </p>
          <p>
            O desafio é definido pela data de São Paulo no servidor e muda à
            meia-noite. Se você estiver jogando, sua partida continua no desafio
            iniciado.
          </p>
          <p>
            O progresso depende deste navegador e do cookie da sessão. Limpar os
            dados pode permitir outra partida. Este protótipo não oferece
            proteção completa contra trapaças.
          </p>
        </div>
      </details>
    </section>
  );
}
function App() {
  const [screen, setScreen] = useState<"home" | "game">("home");
  const [game, setGame] = useState<GameView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState("");
  const [notice, setNotice] = useState("");
  const [shareText, setShareText] = useState("");
  const lock = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const input = useRef<HTMLInputElement>(null);
  async function request(action?: "guess" | "reveal" | "today") {
    if (lock.current) return;
    if (action === "guess" && !answer.trim()) {
      setNotice("Digite o nome de um anime antes de responder.");
      input.current?.focus();
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(
        action
          ? action === "today"
            ? "/api/today"
            : "/api/action"
          : "/api/game",
        action
          ? {
              method: "POST",
              signal: controller.signal,
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action,
                answer,
                version: game?.version,
                date: game?.date,
              }),
            }
          : { cache: "no-store", signal: controller.signal },
      );
      const data = await response.json();
      if (response.status === 409 && data.game) {
        setGame(data.game);
        setShareText("");
        setNotice(
          "A partida já havia sido atualizada. Confira as pistas antes de continuar.",
        );
        return;
      }
      if (!response.ok)
        throw new Error(data.error || "Não foi possível conectar.");
      setGame(data);
      setAnswer("");
      setShareText("");
      if (data.status !== "playing")
        setNotice(
          `${data.status === "won" ? "Você acertou!" : "Partida encerrada."} Resposta: ${data.answer}. Você fez ${data.points} pontos.`,
        );
      if (action === "guess" && data.status === "playing")
        setNotice("Ainda não! Uma nova pista foi revelada.");
      if (action === "reveal")
        setNotice("Nova pista revelada. Você está mais perto.");
    } catch {
      setError(
        "Não conseguimos confirmar a partida. Verifique sua conexão e tente carregar o estado atual antes de continuar.",
      );
    } finally {
      window.clearTimeout(timeout);
      setBusy(false);
      lock.current = false;
    }
  }
  function play() {
    setScreen("game");
    setShareText("");
    void request();
    setTimeout(() => heading.current?.focus(), 0);
  }
  async function share() {
    if (!game || game.status === "playing") return;
    const url = new URL(window.location.href);
    url.hash = "";
    url.search = "";
    const text = `${BRAND} · Desafio #${game.number}\n${game.status === "won" ? "✦" : "○"} ${game.points}/100 pontos\nCinco pistas. Um anime. Você consegue?\n${url.href}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: BRAND, text });
        setNotice("Resultado compartilhado!");
        return;
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
    }
    await copy(text);
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Resultado copiado. Agora é só enviar para os amigos!");
    } catch {
      setShareText(text);
      setNotice("Selecione e copie o texto abaixo.");
    }
  }
  return (
    <>
      <a className="skip" href="#main">
        Ir para o conteúdo
      </a>
      <header className="header shell">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setScreen("home");
          }}
          aria-label={`${BRAND}, início`}
        >
          <span className="brand-icon">
            <Icon name="spark" />
          </span>
          <span className="brand-name">{BRAND}</span>
          <span className="beta">BETA</span>
        </a>
        <nav aria-label="Principal">
          <a href="#como-jogar">
            Como jogar <span aria-hidden="true">↗</span>
          </a>
          <span className="daily-tag">
            <span className="dot" /> Um novo desafio por dia
          </span>
        </nav>
      </header>
      <main id="main" className="shell">
        {screen === "home" ? (
          <section className="hero">
            <div className="hero-copy">
              <div className="pill">
                <span className="dot" /> SEU UNIVERSO, UM DESAFIO POR DIA
              </div>
              <h1>
                Você reconhece
                <br />
                um anime só
                <br />
                pelas <span className="gradient">pistas?</span>
                <span className="star" aria-hidden="true">
                  ✦
                </span>
              </h1>
              <p className="intro">
                Sua memória de otaku tem um novo desafio.
                <br className="desktop-break" /> Cinco pistas para descobrir um
                anime. Quanto
                <br className="desktop-break" /> antes acertar, maior a
                conquista.
              </p>
              <button className="primary hero-button" onClick={play}>
                Jogar o desafio diário <Icon name="arrow" />
              </button>
              <div className="hero-meta">
                <span>
                  <Icon name="clock" /> Alguns minutos
                </span>
                <span>
                  <Icon name="bolt" /> Até 100 pontos
                </span>
              </div>
            </div>
            <div
              className="hero-art"
              aria-label="Ilustração original: cinco pistas, uma descoberta"
            >
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <span className="art-spark s1">✧</span>
              <span className="art-spark s2">+</span>
              <div className="floating-tag">
                <span className="dot" /> MODO DIÁRIO
              </div>
              <div className="mystery-card">
                <div className="card-top">
                  <span>ARQUIVO MISTERIOSO</span>
                  <Icon name="spark" />
                </div>
                <div className="mystery-symbol" aria-hidden="true">
                  ?<span>?</span>
                </div>
                <div className="card-caption">Um universo para descobrir.</div>
                <div className="clue-bars">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <div className="card-bottom">
                  <span>5 PISTAS</span>
                  <span>1 ANIME</span>
                </div>
              </div>
              <div className="float-score">
                <span className="score-icon">
                  <Icon name="bolt" />
                </span>
                <div>
                  <strong>Confie no seu repertório.</strong>
                  <span>Cada pista conta uma história.</span>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="game-section">
            <button className="back" onClick={() => setScreen("home")}>
              ← Voltar ao início
            </button>
            <div className="game-title">
              <div>
                <span className="eyebrow">UM NOVO MISTÉRIO PARA RESOLVER</span>
                <h1 ref={heading} tabIndex={-1}>
                  Desafio {game ? `#${game.number}` : "diário"}
                  <span className="gradient">.</span>
                </h1>
              </div>
              {game && (
                <span className="date-label">
                  {new Intl.DateTimeFormat("pt-BR", {
                    day: "2-digit",
                    month: "long",
                    timeZone: "UTC",
                  }).format(new Date(game.date + "T12:00:00Z"))}
                  <span>Horário de São Paulo</span>
                </span>
              )}
            </div>
            {busy && !game && (
              <div className="loading" role="status">
                <span className="loader" />
                Preparando suas pistas…
              </div>
            )}
            {error && (
              <div role="alert" className="error">
                <p>{error}</p>
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => void request()}
                >
                  Tentar novamente
                </button>
              </div>
            )}
            {game && (
              <>
                <div className="game-layout">
                  <div className="play-panel" aria-busy={busy}>
                    <div className="panel-top">
                      <span className="eyebrow">
                        {game.status === "playing"
                          ? "SIGA AS PISTAS"
                          : "MISTÉRIO REVELADO"}
                      </span>
                      <span className="clue-count">
                        {game.clues.length} / 5 pistas
                      </span>
                    </div>
                    <ol className="clues">
                      {game.clues.map((clue, i) => (
                        <li
                          key={`${game.date}-${i}`}
                          className={
                            i === game.clues.length - 1 ? "latest" : ""
                          }
                        >
                          <span className="clue-number">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <div>
                            <span className="clue-label">PISTA {i + 1}</span>
                            <p>{clue}</p>
                          </div>
                          {i < game.clues.length - 1 && (
                            <Icon name="check" className="clue-check" />
                          )}
                        </li>
                      ))}
                    </ol>
                    {Array.from({ length: 5 - game.clues.length }, (_, i) => (
                      <div className="locked-clue" key={i}>
                        <span>◇</span> Pista {game.clues.length + i + 1}
                        <span>Ainda não revelada</span>
                      </div>
                    ))}
                    {game.status === "playing" ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void request("guess");
                        }}
                        className="answer-form"
                      >
                        <label htmlFor="answer">Qual é o anime?</label>
                        <div className="answer-row">
                          <input
                            ref={input}
                            id="answer"
                            name="answer"
                            placeholder="Digite o nome do anime…"
                            autoComplete="off"
                            autoCorrect="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            enterKeyHint="send"
                            maxLength={200}
                            value={answer}
                            onChange={(e) => setAnswer(e.target.value)}
                            disabled={busy || !!error}
                            aria-describedby="answer-help"
                          />
                          <button
                            className="primary"
                            disabled={busy || !!error}
                            type="submit"
                          >
                            {busy ? "Enviando…" : "Responder"}
                            <Icon name="arrow" />
                          </button>
                        </div>
                        <p id="answer-help" className="field-help">
                          Pode usar o nome original ou uma variação cadastrada.
                        </p>
                        <button
                          className="reveal"
                          type="button"
                          disabled={busy || !!error || game.clues.length === 5}
                          onClick={() => void request("reveal")}
                        >
                          <Icon name="eye" />
                          {game.clues.length === 5
                            ? "Todas as pistas foram reveladas"
                            : "Revelar próxima pista"}
                          {game.clues.length < 5 && (
                            <span>−20 pontos possíveis</span>
                          )}
                        </button>
                      </form>
                    ) : (
                      <section
                        className={`result ${game.status}`}
                        aria-label="Resultado"
                      >
                        <span className="result-symbol">
                          {game.status === "won" ? "✦" : "◇"}
                        </span>
                        <span className="eyebrow">
                          {game.status === "won"
                            ? "VOCÊ DESVENDOU!"
                            : "ESSA FICOU PARA A PRÓXIMA"}
                        </span>
                        <h2>{game.answer}</h2>
                        <p>{game.explanation}</p>
                        <div className="result-points">
                          {game.points}
                          <span>/ 100 pontos</span>
                        </div>
                        <button
                          className="primary"
                          onClick={() => void share()}
                        >
                          <Icon name="share" />
                          Compartilhar resultado
                        </button>
                        <button
                          className="copy-button"
                          onClick={() => {
                            const url = new URL(window.location.href);
                            url.hash = "";
                            url.search = "";
                            void copy(
                              `${BRAND} · Desafio #${game.number}\n${game.points}/100 pontos\nVocê consegue descobrir o anime?\n${url.href}`,
                            );
                          }}
                        >
                          Copiar resultado
                        </button>
                        {shareText && (
                          <textarea
                            aria-label="Texto para compartilhar"
                            readOnly
                            value={shareText}
                            onFocus={(e) => e.currentTarget.select()}
                          />
                        )}
                      </section>
                    )}
                  </div>
                  <aside className="game-aside">
                    <div className="stats-card">
                      <span className="eyebrow">CADA PISTA CONTA</span>
                      <div className="big-score">
                        {game.status === "playing"
                          ? game.possiblePoints
                          : game.points}
                        <span>pts</span>
                      </div>
                      <p>
                        {game.status === "playing"
                          ? "Sua pontuação possível"
                          : "Sua pontuação final"}
                      </p>
                      <div className="attempt-dots" aria-hidden="true">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <span
                            key={n}
                            className={
                              n <= 5 - game.attemptsRemaining ? "used" : ""
                            }
                          />
                        ))}
                      </div>
                      <strong>
                        {game.status === "playing"
                          ? `${game.attemptsRemaining} ${game.attemptsRemaining === 1 ? "resposta disponível" : "respostas disponíveis"}`
                          : "Partida encerrada"}
                      </strong>
                      <div className="score-table">
                        {[100, 80, 60, 40, 20].map((score, i) => (
                          <div
                            key={score}
                            className={
                              i + 1 === game.clues.length ? "current" : ""
                            }
                          >
                            <span>
                              {i + 1} {i === 0 ? "pista" : "pistas"}
                            </span>
                            <span>{score} pts</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="tip">
                      <Icon name="spark" />
                      <p>
                        Sem pressa. Leia com atenção: às vezes, o detalhe mais
                        discreto entrega o universo inteiro.
                      </p>
                    </div>
                    <p className="browser-note">
                      Seu progresso fica vinculado a este navegador. Sem conta,
                      sem complicação.
                    </p>
                  </aside>
                </div>
                {game.date !== game.today && (
                  <div className="new-day">
                    <p>
                      Um novo desafio já está disponível. Sua partida acima
                      continua vinculada a{" "}
                      {game.date.split("-").reverse().join("/")}.
                    </p>
                    <button
                      className="secondary"
                      disabled={busy || !!error}
                      onClick={() => void request("today")}
                    >
                      Ir para o desafio de hoje
                    </button>
                  </div>
                )}
              </>
            )}
            <p className="notice" role="status" aria-live="polite">
              {notice}
            </p>
          </section>
        )}
        <HowTo />
        <section className="end-note">
          <Icon name="spark" />
          <p>
            Um pequeno desafio. Um grande universo.
            <span>Volte amanhã para descobrir o próximo.</span>
          </p>
          <span className="outline-mark" aria-hidden="true">
            ✦
          </span>
        </section>
      </main>
      <footer className="shell">
        <a
          href="#"
          className="footer-brand"
          onClick={(e) => {
            e.preventDefault();
            setScreen("home");
          }}
        >
          {BRAND}
          <span>Feito para quem vive boas histórias.</span>
        </a>
        <p>
          Protótipo independente · Conteúdo inicial sujeito a revisão editorial.
          <br />
          Nome provisório. Sem vínculo com estúdios ou franquias.
        </p>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

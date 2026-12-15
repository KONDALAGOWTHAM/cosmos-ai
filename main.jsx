import React, { useState as state, useEffect as effect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  HashRouter,
  Link as L,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { motion, useScroll } from "motion/react";
import {
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Orbit,
  Sparkles,
  Menu,
  X,
  Volume2,
  VolumeX,
  Heart,
  Pause,
  Play,
  Send,
  UserRound,
  ChevronDown,
  RotateCcw,
} from "lucide-react";
import { create } from "zustand";
import { planets as P, missions, universe, gallery, answer } from "./data";
import Globe, { url } from "./Globe";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/space-grotesk/index.css";
import "./style.css";
const get = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};
const save = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};
const empty = {
  name: "Explorer",
  fav: [],
  seen: [],
  best: 0,
  chats: [],
  score: null,
};
const use = create((set) => ({
  index: 2,
  spin: !matchMedia("(prefers-reduced-motion: reduce)").matches,
  profile: get("demo", empty),
  token: "",
  ...get("prefs", {}),
}));
const change = use.setState;
async function api(path, data, method = data ? "POST" : "GET") {
  if (location.protocol === "file:" || window.assets)
    throw Error("Start the API server for cloud accounts.");
  let r = await fetch((import.meta.env.VITE_API_URL || "") + "/api/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + use.getState().token,
    },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(18000),
  });
  if (!r.headers.get("content-type")?.includes("json"))
    throw Error("API offline. Start the server or use demo mode.");
  let out = await r.json();
  if (!r.ok) throw Error(out.error || "Request failed");
  return out;
}
let queue = Promise.resolve();
function update(patch) {
  let { profile, token } = use.getState(),
    next = { ...profile, ...patch };
  change({ profile: next });
  if (!token) save("demo", next);
  else
    queue = queue
      .then(() => api("user/profile", next, "PATCH"))
      .catch(() =>
        change({ warning: "Sync failed. Sign in again to reconnect." }),
      );
}
const links = {
  Home: "",
  "Solar System": "solar-system",
  Universe: "universe",
  Missions: "missions",
  "Rocket Lab": "rocket-lab",
  Planets: "planets",
  Compare: "compare",
  Gallery: "gallery",
  Quiz: "quiz",
  Dashboard: "dashboard",
  Favorites: "favorites",
  Settings: "settings",
  About: "about",
};
const pad = (n) => String(n).padStart(2, "0");
function Mini({ p }) {
  return (
    <i
      className="mini"
      style={{ backgroundImage: "url(" + url(p.img || p.slug) + ")" }}
    />
  );
}
function HeartBtn({ id }) {
  let { fav } = use().profile,
    on = fav.includes(id);
  return (
    <button
      aria-label="Toggle favorite"
      onClick={() =>
        update({ fav: on ? fav.filter((a) => a !== id) : [...fav, id] })
      }
    >
      <Heart fill={on ? "#ac9bff" : "none"} />
      {on ? "Saved" : "Save"}
    </button>
  );
}
function Sound() {
  let [audio, set] = state(null);
  return (
    <button
      className="round"
      title={audio ? "Mute" : "Ambient sound"}
      onClick={() => {
        if (audio) {
          audio.close();
          set(null);
          return;
        }
        let a = new AudioContext(),
          g = a.createGain();
        g.gain.value = 0.024;
        g.connect(a.destination);
        for (let f of [110, 164.81, 220.4]) {
          let o = a.createOscillator();
          o.frequency.value = f;
          o.connect(g);
          o.start();
        }
        set(a);
      }}
    >
      {audio ? <Volume2 /> : <VolumeX />}
    </button>
  );
}
function App() {
  let { scrollYProgress } = useScroll(),
    path = useLocation().pathname,
    [page, slug] = path.slice(1).split("/"),
    [open, set] = state(false),
    { warning } = use();
  effect(() => {
    set(false);
    scrollTo(0, 0);
  }, [path]);
  return (
    <>
      <div
        className="sky"
        style={{ backgroundImage: "url(" + url("stars_milky_way") + ")" }}
      />
      <div className="stars" />
      <motion.div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100%",
          height: 2,
          background: "#b19aff",
          zIndex: 9,
          transformOrigin: "left",
          scaleX: scrollYProgress,
        }}
      />
      <header>
        <L to="/" className="logo">
          <Orbit />
          COSMOS <em>AI</em>
        </L>
        <nav>
          {Object.entries(links)
            .slice(0, 5)
            .map(([k, v]) => (
              <L key={k} className={page === v ? "active" : ""} to={"/" + v}>
                {k}
              </L>
            ))}
        </nav>
        <Sound />
        <L className="btn ask" to="/cosmo-ai">
          <Sparkles />
          Ask COSMO
        </L>
        <button className="round" aria-label="Menu" onClick={() => set(!open)}>
          {open ? <X /> : <Menu />}
        </button>
        {open && (
          <aside onClick={() => set(false)}>
            {Object.entries({
              ...links,
              "COSMO AI": "cosmo-ai",
              Profile: "profile",
            }).map(([k, v]) => (
              <L key={k} to={"/" + v}>
                {k}
                <ArrowUpRight />
              </L>
            ))}
          </aside>
        )}
      </header>
      {warning && <p role="alert">{warning}</p>}
      <motion.main key={path} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        {!page ? (
          <Home />
        ) : (
          <section>
            <Pages page={page} slug={slug} />
          </section>
        )}
      </motion.main>
    </>
  );
}
function Home() {
  let { index, spin } = use(),
    p = P[index],
    select = (i) => change({ index: (i + 8) % 8 });
  effect(() => {
    let key = (e) => {
      if (e.key === "ArrowRight") select(index + 1);
      if (e.key === "ArrowLeft") select(index - 1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [index]);
  return (
    <>
      <div className="hero">
        <Globe p={p} spin={spin} />
        <article>
          <small>
            <b /> INTERACTIVE SPACE EXPLORER
          </small>
          <h1>
            Beyond the
            <br />
            Known
            <br />
            <span>Universe.</span>
          </h1>
          <p>
            Embark on a journey through planets, galaxies,
            <br className="desktop" /> and the mysteries of existence.
          </p>
          <div className="row">
            <L className="btn primary" to="/solar-system">
              Begin Exploration <ArrowUpRight />
            </L>
            <L to="/cosmo-ai" className="btn">
              <Sparkles />
              Meet COSMO AI
            </L>
          </div>
        </article>
        <L className="tag" to={"/planets/" + p.slug}>
          <small>PLANET {pad(index + 1)} / 08</small>
          {p.name} <ArrowUpRight />
        </L>
        <div className="strip">
          <div className="row controls">
            <button
              className="round"
              title="Previous planet"
              onClick={() => select(index - 1)}
            >
              <ArrowLeft />
            </button>
            <button
              className="round"
              title="Next planet"
              onClick={() => select(index + 1)}
            >
              <ArrowRight />
            </button>
          </div>
          <div className="rail">
            {P.map((x, i) => (
              <button
                key={i}
                className={index === i ? "chosen" : ""}
                onClick={(e) => {
                  select(i);
                  const item = e.currentTarget;
                  const rail = item.parentElement;
                  const box = item.getBoundingClientRect();
                  const bounds = rail.getBoundingClientRect();
                  rail.scrollLeft +=
                    box.left - bounds.left + (box.width - bounds.width) / 2;
                }}
              >
                <Mini p={x} />
                {x.name}
              </button>
            ))}
          </div>
          <button
            className="round"
            title="Toggle rotation"
            onClick={() => change({ spin: !spin })}
          >
            {spin ? <Pause /> : <Play />}
          </button>
        </div>
      </div>
      <section>
        <small>01 / DISCOVERY</small>
        <h2>Explore further</h2>
        <Cards data={universe.slice(0, 3)} base="universe" />
        <h2>Mission archive</h2>
        <Cards data={missions.slice(-3)} base="missions" />
        <L to="/about">About COSMOS AI & credits →</L>
      </section>
    </>
  );
}
function Cards({ data, base }) {
  return (
    <div className="grid">
      {data.map((x) => (
        <L
          className="card"
          key={x.slug}
          to={
            "/" +
            (base === "gallery" ? (x.year ? "planets" : "universe") : base) +
            "/" +
            x.slug
          }
        >
          <Mini p={x} />
          <small>{x.type || "DEEP SPACE"}</small>
          <h3>
            {x.name} <ArrowUpRight />
          </h3>
        </L>
      ))}
    </div>
  );
}
const collections = { planets: P, universe, missions, gallery };
function Pages({ page, slug }) {
  let [query, set] = state(""),
    data = collections[page],
    profile = use().profile;
  if (data && slug) {
    let x = data.find((x) => x.slug === slug);
    return x ? <Detail x={x} page={page} /> : <Missing />;
  }
  if (data) {
    let filtered = data.filter((x) =>
      (x.name + " " + (x.type || ""))
        .toLowerCase()
        .includes(query.toLowerCase()),
    );
    return (
      <>
        <small>EXPLORER / {data.length} ENTRIES</small>
        <h2>{page}</h2>
        <div className="row">
          <input
            placeholder="Search by name or type"
            value={query}
            onChange={(e) => set(e.target.value)}
          />
          {page === "planets" && (
            <L className="btn" to="/compare">
              Compare
            </L>
          )}
        </div>
        {filtered.length ? (
          <Cards data={filtered} base={page} />
        ) : (
          <p>No matches. Try a different name.</p>
        )}
      </>
    );
  }
  if (page === "favorites")
    return (
      <>
        <h2>Favorites</h2>
        {!profile.fav.length && (
          <p>Save a planet, mission or discovery to see it here.</p>
        )}
        {["planets", "missions", "universe"].map((k) => (
          <Cards
            key={k}
            data={collections[k].filter((x) =>
              profile.fav.includes(k + "/" + x.slug),
            )}
            base={k}
          />
        ))}
      </>
    );
  if (
    [
      "dashboard",
      "achievements",
      "profile",
      "settings",
      "login",
      "register",
    ].includes(page)
  )
    return <Account page={page} />;
  return (
    {
      "solar-system": <Solar />,
      compare: <Compare />,
      "rocket-lab": <Lab />,
      "cosmo-ai": <Chat />,
      quiz: <Quiz result={slug === "results"} />,
      about: (
        <>
          <h2>About Cosmos AI</h2>
          <p>
            An interactive astronomy field guide. Distances, temperatures and
            orbital periods are approximate. Visual sizes and orbits are
            illustrative.
          </p>
          <p>
            Textures by{" "}
            <a href="https://www.solarsystemscope.com/textures/">
              Solar System Scope
            </a>
            , adapted with lighting and cropping under{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
            .
          </p>
          <L to="/dashboard">Open dashboard →</L>
        </>
      ),
    }[page] || <Missing />
  );
}
function Missing() {
  return (
    <>
      <h2>404 · Out of orbit</h2>
      <L to="/">Return home</L>
    </>
  );
}
const metrics = {
  diameter: "Diameter (km)",
  distance: "Distance from Sun (million km)",
  year: "Year (Earth days)",
  temp: "Temperature (°C)",
};
function Detail({ x, page }) {
  let { spin, profile } = use(),
    id = page + "/" + x.slug;
  effect(() => {
    if (!profile.seen.includes(id)) update({ seen: [...profile.seen, id] });
  }, [id]);
  return (
    <div className="detail">
      <div>
        <L to={"/" + page}>← All {page}</L>
        <h2>{x.name}</h2>
        <small>{x.type}</small>
        <p>{x.info}</p>
        {x.year &&
          Object.entries(metrics).map(([k, v]) => (
            <div className="line" key={k}>
              {v}
              <strong>{x[k]}</strong>
            </div>
          ))}
        <div className="row">
          <HeartBtn id={id} />
          {x.year && (
            <L
              className="btn"
              to="/compare"
              onClick={() => change({ index: P.indexOf(x) })}
            >
              Compare
            </L>
          )}
          <L className="btn" to="/quiz">
            Quiz
          </L>
        </div>
      </div>
      {x.year ? (
        <Globe spin={spin} p={x} />
      ) : (
        <img src={url(x.img)} alt={x.img + " texture"} />
      )}
    </div>
  );
}
function Compare() {
  let [a, A] = state(use().index),
    [b, B] = state(a === 3 ? 2 : 3);
  let pick = (i, f) => (
    <select aria-label="Planet" value={i} onChange={(e) => f(+e.target.value)}>
      {P.map((p, j) => (
        <option key={j} value={j}>
          {p.name}
        </option>
      ))}
    </select>
  );
  return (
    <>
      <h2>Compare planets</h2>
      <div className="line">
        {pick(a, A)} vs {pick(b, B)}
      </div>
      {Object.entries(metrics).map(([k, v]) => (
        <div className="line" key={k}>
          <strong>{P[a][k]}</strong>
          {v}
          <strong>{P[b][k]}</strong>
        </div>
      ))}
    </>
  );
}
function Solar() {
  let { spin, index } = use(),
    [speed, set] = state(1),
    [tilt, angle] = state(0),
    p = P[index];
  return (
    <div className="detail">
      <div>
        <small>ORBITAL VIEW · ILLUSTRATIVE SCALE</small>
        <h2>Solar System</h2>
        <div className="row">
          <button onClick={() => change({ spin: !spin })}>
            {spin ? "Pause" : "Play"}
          </button>
          <select
            aria-label="Orbit speed"
            value={speed}
            onChange={(e) => set(+e.target.value)}
          >
            {[0.5, 1, 2, 4].map((n) => (
              <option key={n} value={n}>
                {n}×
              </option>
            ))}
          </select>
          <L className="btn" to="/planets">
            All planets
          </L>
        </div>
        <label className="line">
          View tilt
          <input
            type="range"
            min="0"
            max="58"
            value={tilt}
            onChange={(e) => angle(e.target.value)}
          />
        </label>
        <h3>{p.name}</h3>
        <p>{p.info}</p>
        <L className="btn primary" to={"/planets/" + p.slug}>
          Explore {p.name} <ArrowRight />
        </L>
      </div>
      <div
        className="system"
        style={{ transform: "perspective(1200px) rotateX(" + tilt + "deg)" }}
      >
        <Mini p={{ slug: "sun" }} />
        {P.map((x, i) => (
          <div
            key={i}
            style={{
              width: 18 + i * 11 + "%",
              animationDuration: (18 + i * 9) / speed + "s",
              animationDelay: (-i * 13) / speed + "s",
              animationPlayState: spin ? "running" : "paused",
            }}
          >
            <button
              title={x.name}
              onClick={() => change({ index: i })}
              className={i === index ? "highlight" : ""}
            >
              <Mini p={x} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
function Lab() {
  let [time, set] = state(-1);
  effect(() => {
    if (time < 0 || time >= 10) return;
    let t = setTimeout(() => set(time + 1), 1000);
    return () => clearTimeout(t);
  }, [time]);
  return (
    <div className="detail">
      <div>
        <small>SIMULATION / 01</small>
        <h2>Rocket Lab</h2>
        <p aria-live="polite">
          {time < 0
            ? "Launch a virtual science mission."
            : time < 5
              ? "T − 0" + (5 - time)
              : time < 10
                ? "Liftoff · T + 0" + (time - 5)
                : "Flight sequence complete"}
        </p>
        <button className="primary" onClick={() => set(time < 0 ? 0 : -1)}>
          {time < 0 ? "Start countdown" : "Reset"} <RotateCcw />
        </button>
      </div>
      <div className="pad">
        <svg
          viewBox="0 0 100 250"
          style={{
            transform: time >= 5 ? "translateY(-160%)" : "",
            transition: time >= 5 ? "transform 5s ease-in" : "",
          }}
        >
          <path d="M25 185V70Q25 30 50 5Q75 30 75 70V185Z" fill="white" />
          <circle cx="50" cy="70" r="15" fill="#26385e" />
          <path
            fill="#987aff"
            d="M25 130L5 180V205L25 185M75 130L95 180V205L75 185M25 160H75V175H25Z"
          />
          {time >= 5 && <path fill="orange" d="M30 185L50 250L70 185Z" />}
        </svg>
      </div>
    </div>
  );
}
function Chat() {
  let { chats } = use().profile,
    [q, set] = state(""),
    [busy, wait] = state(false),
    end = useRef();
  effect(
    () => void end.current?.scrollIntoView({ block: "nearest" }),
    [chats, busy],
  );
  async function send(s) {
    s = s.trim();
    if (!s || busy) return;
    set("");
    wait(true);
    let msg;
    try {
      msg = await api("ai/chat", { q: s, history: chats.slice(-4) });
    } catch {
      msg = { a: answer(s, chats), source: "Local guide" };
    }
    update({ chats: [...chats, { q: s, ...msg }].slice(-30) });
    wait(false);
  }
  return (
    <div className="narrow">
      <small>SPACE ASSISTANT</small>
      <h2>COSMO AI</h2>
      <div className="row">
        {["Compare Mars and Earth", "Black holes", "Chandrayaan-3"].map((x) => (
          <button key={x} onClick={() => send(x)}>
            {x}
          </button>
        ))}
      </div>
      {chats.map(({ q, a, source }, i) => (
        <div key={i}>
          <h3>{q}</h3>
          <small>{source}</small>
          <p>{a}</p>
        </div>
      ))}
      {busy && <p>Thinking…</p>}
      <form
        ref={end}
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          send(q);
        }}
      >
        <input
          maxLength={500}
          value={q}
          onChange={(e) => set(e.target.value)}
          placeholder="Ask about space…"
        />
        <button className="primary" disabled={busy} aria-label="Send">
          <Send />
        </button>
      </form>
      <button disabled={busy} onClick={() => update({ chats: [] })}>
        Clear history
      </button>
    </div>
  );
}
let questions = [
  ["Which planet is hottest?", 1],
  ["Which planet has the Great Red Spot?", 4],
  ["Which planet has a tilt near 98°?", 6],
  ["Which planet has the shortest year?", 0],
  ["Which planet is home to Jezero crater?", 3],
];
function Quiz({ result }) {
  let [i, set] = state(0),
    [points, score] = state(0),
    [pick, select] = state(null),
    nav = useNavigate(),
    { best, score: last } = use().profile,
    [q, a] = questions[i];
  if (result)
    return (
      <>
        <h2>{last == null ? "No attempts yet" : last + " / 5 correct"}</h2>
        <L to="/quiz" className="btn">
          Start quiz
        </L>
      </>
    );
  return (
    <div className="narrow">
      <small>QUESTION {i + 1} / 5</small>
      <h3>{q}</h3>
      <div className="row">
        {P.map((x, j) => (
          <button
            key={j}
            className={pick === j ? "primary" : ""}
            disabled={pick !== null}
            onClick={() => {
              select(j);
              score(points + Number(j === a));
            }}
          >
            {x.name}
          </button>
        ))}
      </div>
      {pick !== null && (
        <>
          <p>
            {pick === a ? "Correct!" : "Answer — " + P[a].name + "."}{" "}
            {P[a].info}
          </p>
          <button
            onClick={() => {
              if (i === 4) {
                update({ score: points, best: Math.max(best, points) });
                nav("/quiz/results");
              } else {
                set(i + 1);
                select(null);
              }
            }}
          >
            {i === 4 ? "Results" : "Next"} <ArrowRight />
          </button>
        </>
      )}
    </div>
  );
}
function Account({ page }) {
  let { profile: p, spin, token } = use(),
    [err, set] = state(""),
    nav = useNavigate();
  async function submit(e) {
    e.preventDefault();
    let data = Object.fromEntries(new FormData(e.target));
    if (page === "profile") {
      update({ name: data.name });
      return set("Name updated");
    }
    try {
      let r = await api("auth/" + page, data);
      change({ ...r, warning: "" });
      nav("/dashboard");
    } catch (err) {
      set(err.message);
    }
  }
  return (
    <div className="narrow">
      <small>{token ? "SIGNED IN" : "LOCAL DEMO"}</small>
      <h2>{page === "dashboard" ? p.name : page}</h2>
      {["login", "register", "profile"].includes(page) ? (
        <form onSubmit={submit}>
          {page !== "login" && (
            <input
              name="name"
              placeholder="Display name"
              required
              defaultValue={page === "profile" ? p.name : ""}
              maxLength={40}
            />
          )}
          {page !== "profile" && (
            <>
              <input name="email" type="email" required placeholder="Email" />
              <input
                name="password"
                type="password"
                required
                minLength={8}
                placeholder="Password (8+ characters)"
              />
            </>
          )}
          <button className="primary">
            {page === "profile" ? "Save name" : page}
          </button>
          <p>{err}</p>
        </form>
      ) : (
        <>
          <div className="line">
            Discoveries visited <b>{p.seen.length}</b>
          </div>
          <div className="line">
            Best quiz score <b>{p.best} / 5</b>
          </div>
          <p>
            Badges earned ·{" "}
            {p.seen.length
              ? "First discovery"
              : "Explore a planet to unlock your first badge"}{" "}
            {p.best === 5 ? " · Quiz master" : ""}
          </p>
          <button
            onClick={() => {
              save("prefs", { spin: !spin });
              change({ spin: !spin });
            }}
          >
            Auto rotation · {spin ? "On" : "Off"}
          </button>
        </>
      )}
      <div className="row">
        {[
          "dashboard",
          "profile",
          "favorites",
          "quiz",
          ...(token ? [] : ["login", "register"]),
        ]
          .filter((x) => x !== page)
          .map((x) => (
            <L key={x} className="btn" to={"/" + x}>
              {x}
            </L>
          ))}
        {token && (
          <button
            onClick={() => {
              change({ token: "", profile: get("demo", empty) });
              nav("/");
            }}
          >
            Log out
          </button>
        )}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")).render(
  <HashRouter>
    <App />
  </HashRouter>,
);

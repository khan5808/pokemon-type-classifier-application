import { useMemo, useState } from "react";
import { pokemon, speciesCount, type Pokemon } from "./pokedex";

type IconName =
  | "activity"
  | "arrow"
  | "bolt"
  | "chevron"
  | "database"
  | "flask"
  | "heart"
  | "info"
  | "search"
  | "shield"
  | "sparkles"
  | "swords"
  | "users";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    activity: (
      <>
        <path d="M3 12h4l2.2-7 4.1 14 2.2-7H21" />
      </>
    ),
    arrow: (
      <>
        <path d="M5 12h14M13 6l6 6-6 6" />
      </>
    ),
    bolt: (
      <>
        <path d="m13 2-8 12h7l-1 8 8-12h-7l1-8Z" />
      </>
    ),
    chevron: (
      <>
        <path d="m9 18 6-6-6-6" />
      </>
    ),
    database: (
      <>
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
      </>
    ),
    flask: (
      <>
        <path d="M9 3h6M10 3v5l-5.5 9.5A2.3 2.3 0 0 0 6.5 21h11a2.3 2.3 0 0 0 2-3.5L14 8V3" />
        <path d="M7.5 14h9" />
      </>
    ),
    heart: (
      <>
        <path d="M20.8 4.7a5.4 5.4 0 0 0-7.6 0L12 5.9l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.7a5.4 5.4 0 0 0 0-7.6Z" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6M12 7h.01" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    shield: (
      <>
        <path d="M12 22s8-3.7 8-10V5l-8-3-8 3v7c0 6.3 8 10 8 10Z" />
      </>
    ),
    sparkles: (
      <>
        <path d="m12 3 1.2 3.8L17 8l-3.8 1.2L12 13l-1.2-3.8L7 8l3.8-1.2L12 3ZM5 14l.8 2.2L8 17l-2.2.8L5 20l-.8-2.2L2 17l2.2-.8L5 14ZM19 13l.7 1.8 1.8.7-1.8.7L19 18l-.7-1.8-1.8-.7 1.8-.7L19 13Z" />
      </>
    ),
    swords: (
      <>
        <path d="m14.5 5.5 4-2 2 2-2 4-9 9-4 1 1-4 8-10ZM9.5 5.5l-4-2-2 2 2 4 4 4M14.5 14.5l4 4" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
      </>
    ),
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

const stats = [
  { key: "hp", label: "HP", icon: "heart" as IconName, color: "#ef5a67" },
  { key: "attack", label: "Attack", icon: "swords" as IconName, color: "#ef8b43" },
  { key: "defense", label: "Defense", icon: "shield" as IconName, color: "#e8aa38" },
  { key: "spAttack", label: "Sp. Attack", icon: "sparkles" as IconName, color: "#607eea" },
  { key: "spDefense", label: "Sp. Defense", icon: "activity" as IconName, color: "#5dbf82" },
  { key: "speed", label: "Speed", icon: "bolt" as IconName, color: "#bc65dc" },
] as const;

type StatKey = (typeof stats)[number]["key"];

const pokemonShapes = [
  "Ball",
  "Squiggle",
  "Fish",
  "Arms",
  "Blob",
  "Upright",
  "Legs",
  "Quadruped",
  "Wings",
  "Tentacles",
  "Heads",
  "Humanoid",
  "Bug wings",
  "Armor",
] as const;

const pokemonColors = [
  "Black",
  "Blue",
  "Brown",
  "Gray",
  "Green",
  "Pink",
  "Purple",
  "Red",
  "White",
  "Yellow",
] as const;

type PokemonShape = Pokemon["shape"];
type PokemonColor = Pokemon["color"];

const pokemonById = new Map(pokemon.map((entry) => [entry.id, entry]));
const defaultPokemon = pokemonById.get(6) ?? pokemon[0];
const pageSize = 24;
const dexNumber = (entry: Pokemon) => `#${String(entry.dex).padStart(3, "0")}`;

function normalizeName(name: string) {
  return name.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]/g, "");
}

const searchableRoster = pokemon.map((entry) => ({ entry, name: normalizeName(entry.name) }));

function searchPokemon(query: string) {
  const text = query.trim();
  if (!text) return pokemon;
  if (/^#?\d+$/.test(text)) {
    const dex = Number(text.replace(/^#/, ""));
    return pokemon.filter((entry) => entry.dex === dex);
  }
  const name = normalizeName(text);
  return name
    ? searchableRoster.filter((record) => record.name.includes(name)).map(({ entry }) => entry)
    : [];
}

function PokemonSearch({ value, onChange, label }: {
  value: string;
  onChange: (query: string) => void;
  label: string;
}) {
  return (
    <label className="searchbox">
      <Icon name="search" />
      <input
        type="search"
        aria-label={label}
        placeholder="Search by name or Pokédex number"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

const typeClass: Record<string, string> = {
  Fire: "fire",
  Flying: "flying",
  Electric: "electric",
  Grass: "grass",
  Poison: "poison",
  Water: "water",
  Ghost: "ghost",
  Dragon: "dragon",
  Fighting: "fighting",
  Steel: "steel",
  Dark: "dark",
  Psychic: "psychic",
  Ground: "ground",
  Ice: "ice",
  Rock: "rock",
  Bug: "bug",
  Fairy: "fairy",
  Normal: "normal",
};

// Attacking type → defending types that take 2×, ½×, or 0× damage.
const attackMatchups: Record<string, [strong: string[], resisted: string[], immune?: string[]]> = {
  Normal: [[], ["Rock", "Steel"], ["Ghost"]],
  Fire: [["Grass", "Ice", "Bug", "Steel"], ["Fire", "Water", "Rock", "Dragon"]],
  Water: [["Fire", "Ground", "Rock"], ["Water", "Grass", "Dragon"]],
  Electric: [["Water", "Flying"], ["Electric", "Grass", "Dragon"], ["Ground"]],
  Grass: [["Water", "Ground", "Rock"], ["Fire", "Grass", "Poison", "Flying", "Bug", "Dragon", "Steel"]],
  Ice: [["Grass", "Ground", "Flying", "Dragon"], ["Fire", "Water", "Ice", "Steel"]],
  Fighting: [["Normal", "Ice", "Rock", "Dark", "Steel"], ["Poison", "Flying", "Psychic", "Bug", "Fairy"], ["Ghost"]],
  Poison: [["Grass", "Fairy"], ["Poison", "Ground", "Rock", "Ghost"], ["Steel"]],
  Ground: [["Fire", "Electric", "Poison", "Rock", "Steel"], ["Grass", "Bug"], ["Flying"]],
  Flying: [["Grass", "Fighting", "Bug"], ["Electric", "Rock", "Steel"]],
  Psychic: [["Fighting", "Poison"], ["Psychic", "Steel"], ["Dark"]],
  Bug: [["Grass", "Psychic", "Dark"], ["Fire", "Fighting", "Poison", "Flying", "Ghost", "Steel", "Fairy"]],
  Rock: [["Fire", "Ice", "Flying", "Bug"], ["Fighting", "Ground", "Steel"]],
  Ghost: [["Psychic", "Ghost"], ["Dark"], ["Normal"]],
  Dragon: [["Dragon"], ["Steel"], ["Fairy"]],
  Dark: [["Psychic", "Ghost"], ["Fighting", "Dark", "Fairy"]],
  Steel: [["Ice", "Rock", "Fairy"], ["Fire", "Water", "Electric", "Steel"]],
  Fairy: [["Fighting", "Dragon", "Dark"], ["Fire", "Poison", "Steel"]],
};

const initialStats: Record<StatKey, number> = {
  hp: 78,
  attack: 84,
  defense: 78,
  spAttack: 109,
  spDefense: 85,
  speed: 100,
};

function Pokeball({ small = false }: { small?: boolean }) {
  return (
    <span className={`pokeball ${small ? "small" : ""}`}>
      <span />
    </span>
  );
}

function TypePill({ type }: { type: string }) {
  return (
    <span className={`type-pill ${typeClass[type] || "psychic"}`}>
      <span className="type-dot" />
      {type}
    </span>
  );
}

function PokemonSprite({ id, name }: { id: number; name: string }) {
  const [attempt, setAttempt] = useState(0);
  if (attempt > 1) {
    return (
      <span className="sprite-fallback" role="img" aria-label={`${name} sprite unavailable`}>
        <Pokeball />
      </span>
    );
  }
  return (
    <img
      src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${attempt === 1 ? "other/official-artwork/" : ""}${id}.png`}
      alt={`${name} sprite`}
      loading="lazy"
      onError={() => setAttempt((current) => current + 1)}
    />
  );
}

function getTeamWeaknesses(team: Pokemon[]) {
  return Object.entries(attackMatchups)
    .map(([type, [strong, resisted, immune = []]]) => {
      const matchups = team.map(({ name, types }) => ({
        name,
        damage: types.reduce((damage, defense) => damage * (
          immune.includes(defense) ? 0 : strong.includes(defense) ? 2 : resisted.includes(defense) ? 0.5 : 1
        ), 1),
      }));
      return {
        type,
        weak: matchups.filter(({ damage }) => damage > 1),
        covered: matchups.filter(({ damage }) => damage < 1),
      };
    })
    .filter(({ weak }) => weak.length > 0)
    .sort((a, b) =>
      b.weak.length - a.weak.length ||
      a.covered.length - b.covered.length ||
      a.type.localeCompare(b.type),
    );
}

function TeamDefense({ team }: { team: Pokemon[] }) {
  const weaknesses = getTeamWeaknesses(team);
  return (
    <div className="result-content team-result w-full">
      <div className="result-icon">
        <Icon name="shield" size={28} />
      </div>
      <p className="mb-2 text-xs font-bold tracking-widest text-indigo-100">TYPE MATCHUPS</p>
      <h2>Defensive weaknesses</h2>
      <p className="mt-2 text-sm text-indigo-100">
        {weaknesses.length === 0
          ? "No attack type is super effective against this lineup."
          : "Sorted by how many teammates take super-effective damage. Open a type for details."}
      </p>
      <ul className="mt-4 space-y-2 text-left">
        {weaknesses.map(({ type, weak, covered }) => (
          <li key={type}>
            <details className="rounded-lg border border-white/20 bg-black/15 px-3 text-sm">
              <summary className="min-h-11 cursor-pointer content-center rounded font-semibold focus-visible:outline-2 focus-visible:outline-white">
                <span aria-hidden="true" className={`mx-1 inline-block size-2.5 rounded-full ${typeClass[type]}`} />
                {type} <span className="font-normal text-indigo-100">· {weak.length}/{team.length} weak</span>
              </summary>
              <div className="space-y-2 border-t border-white/20 py-2 text-indigo-50">
                <p><strong>Weak:</strong> {weak.map(({ name, damage }) => `${name} (${damage}×)`).join(", ")}</p>
                <p><strong>Resists or is immune:</strong> {covered.length
                  ? covered.map(({ name, damage }) => `${name} (${damage}×)`).join(", ")
                  : "None"}</p>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}

type TypeProbability = { type: string; probability: number };

async function predictWithExtraTrees(
  input: number[],
  shape: PokemonShape,
  color: PokemonColor,
): Promise<{
  types: string[];
  confidence: number;
  hasType2: boolean;
  presenceConfidence: number;
  primaryProbabilities: TypeProbability[];
  secondaryProbabilities: TypeProbability[];
}> {
  const response = await fetch("/api/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ stats: input, shape, color }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.error || "The model could not process this input.");
  }
  return response.json();
}

function ProbabilityRanking({ probabilities }: { probabilities: TypeProbability[] }) {
  const [showAll, setShowAll] = useState(false);
  const visible = showAll ? probabilities : probabilities.slice(0, 5);
  return (
    <section className="mt-5 border-t border-white/20 pt-4 text-left" aria-label="Type probability ranking">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-white">Type probabilities</h3>
        <span className="rounded-full bg-white/15 px-2 py-1 text-xs font-semibold text-white">
          Extra Trees
        </span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-slate-200">
        Ranked by probability from the trained Extra Trees models.
      </p>
      <ol className="mt-4 space-y-3">
        {visible.map(({ type, probability }, index) => (
          <li key={type} className="text-sm">
            <div className="mb-1.5 flex items-center gap-2">
              <span className="w-5 shrink-0 text-xs tabular-nums text-slate-200">{index + 1}</span>
              <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${typeClass[type]}`} />
              <span className="font-medium text-white">{type}</span>
              <span className="ml-auto font-semibold tabular-nums text-white">
                {probability.toFixed(1)}%
              </span>
            </div>
            <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-white/15">
              <div className={`h-full rounded-full ${typeClass[type]}`} style={{ width: `${probability}%` }} />
            </div>
          </li>
        ))}
      </ol>
      <button
        type="button"
        aria-expanded={showAll}
        onClick={() => setShowAll((current) => !current)}
        className="mt-3 min-h-11 w-full cursor-pointer rounded-lg border border-white/25 px-3 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        {showAll ? "Show top 5 types" : `Show all ${probabilities.length} types`}
      </button>
    </section>
  );
}

export default function App() {
  const [mode, setMode] = useState<"custom" | "pokemon" | "team">("custom");
  const [values, setValues] = useState(initialStats);
  const [selected, setSelected] = useState(defaultPokemon);
  const [shape, setShape] = useState<PokemonShape>(defaultPokemon.shape);
  const [color, setColor] = useState<PokemonColor>(defaultPokemon.color);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [teamQuery, setTeamQuery] = useState("");
  const [result, setResult] = useState<{
    types: string[];
    confidence: number;
    label: string;
    probabilities: TypeProbability[];
    hasType2: boolean;
    presenceConfidence: number;
  } | null>(null);
  const [predictionError, setPredictionError] = useState("");
  const [predicting, setPredicting] = useState(false);
  const [team, setTeam] = useState([6, 25, 3, 9, 94, 0]);

  const total = Object.values(values).reduce((sum, value) => sum + value, 0);
  const filtered = useMemo(() => searchPokemon(query), [query]);
  const teamOptions = useMemo(() => searchPokemon(teamQuery), [teamQuery]);
  const pageStart = page * pageSize;
  const pageEnd = Math.min(pageStart + pageSize, filtered.length);

  const teamSlots = team.map((id) => pokemonById.get(id));
  const selectedTeam = teamSlots.filter((member): member is Pokemon => member !== undefined);

  const predict = async () => {
    setPredicting(true);
    setResult(null);
    setPredictionError("");
    try {
      const input = mode === "pokemon" ? selected.stats : stats.map((stat) => values[stat.key]);
      const inputShape = mode === "pokemon" ? selected.shape : shape;
      const inputColor = mode === "pokemon" ? selected.color : color;
      const prediction = await predictWithExtraTrees(input, inputShape, inputColor);
      setResult({
        types: prediction.types,
        confidence: prediction.confidence,
        hasType2: prediction.hasType2,
        presenceConfidence: prediction.presenceConfidence,
        label: mode === "pokemon" ? selected.name : "Custom Pokémon",
        probabilities: prediction.primaryProbabilities,
      });
    } catch (error) {
      setPredictionError(error instanceof Error ? error.message : "The model could not complete the prediction.");
    } finally {
      setPredicting(false);
    }
  };

  const setAppMode = (nextMode: "custom" | "pokemon" | "team") => {
    setMode(nextMode);
    setResult(null);
  };

  const updateTeamSlot = (index: number, id: number) => {
    setTeam((current) => current.map((value, slot) => (slot === index ? id : value)));
  };

  const selectPokemon = (p: Pokemon) => {
    setSelected(p);
    const next = {} as Record<StatKey, number>;
    stats.forEach((stat, index) => {
      next[stat.key] = p.stats[index];
    });
    setValues(next);
    setShape(p.shape);
    setColor(p.color);
    setResult(null);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="TypeScope home">
          <span className="brand-mark">
            <Pokeball small />
          </span>
          <span>
            Type<span>Scope</span>
          </span>
        </a>
        <button className="model-status">
          <span /> Demo mode
        </button>
      </header>

      <main>
        <section className="hero" id="predictor">
          <div className="eyebrow">
            <Icon name="sparkles" size={14} /> ML-powered Pokémon analysis
          </div>
          <h1>
            What type is your <span>Pokémon?</span>
          </h1>
          <p>
            Predict a Pokémon’s type from its stats, body shape, and color, or see which attack
            types your team is weak to.
          </p>
        </section>

        <section className="workspace">
          <div className="mode-switch" role="tablist">
            <button
              className={mode === "custom" ? "active" : ""}
              onClick={() => setAppMode("custom")}
              role="tab"
              aria-selected={mode === "custom"}
            >
              <Icon name="flask" /> Custom base stats
            </button>
            <button
              className={mode === "pokemon" ? "active" : ""}
              onClick={() => setAppMode("pokemon")}
              role="tab"
              aria-selected={mode === "pokemon"}
            >
              <Icon name="database" /> Choose a Pokémon
            </button>
            <button
              className={mode === "team" ? "active" : ""}
              onClick={() => setAppMode("team")}
              role="tab"
              aria-selected={mode === "team"}
            >
              <Icon name="users" /> Team coverage
            </button>
          </div>

          <div className="panel">
            <div className="form-side">
              {mode === "custom" ? (
                <>
                  <div className="section-heading">
                    <div>
                      <h2>Base stats</h2>
                      <p>Set each stat from 1 to 255.</p>
                    </div>
                    <div className="total-stat">
                      <span>BASE STAT TOTAL</span>
                      <strong>{total}</strong>
                    </div>
                  </div>
                  <div className="stat-list">
                    {stats.map((stat) => (
                      <div className="stat-row" key={stat.key}>
                        <div className="stat-label" style={{ color: stat.color }}>
                          <Icon name={stat.icon} size={16} />
                          <span>{stat.label}</span>
                        </div>
                        <input
                          aria-label={stat.label}
                          type="range"
                          min="1"
                          max="255"
                          value={values[stat.key]}
                          style={
                            {
                              "--fill": `${values[stat.key] / 2.55}%`,
                              "--stat-color": stat.color,
                            } as React.CSSProperties
                          }
                          onChange={(e) => {
                            setValues({ ...values, [stat.key]: Number(e.target.value) });
                            setResult(null);
                          }}
                        />
                        <input
                          className="stat-input"
                          aria-label={`${stat.label} value`}
                          type="number"
                          min="1"
                          max="255"
                          value={values[stat.key]}
                          onChange={(e) => {
                            setValues({
                              ...values,
                              [stat.key]: Math.min(255, Math.max(1, Number(e.target.value))),
                            });
                            setResult(null);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="trait-fields">
                    <label>
                      <span>Body shape</span>
                      <select
                        value={shape}
                        onChange={(event) => {
                          setShape(event.target.value as PokemonShape);
                          setResult(null);
                        }}
                      >
                        {pokemonShapes.map((option) => (
                          <option value={option} key={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span>Primary color</span>
                      <select
                        value={color}
                        onChange={(event) => {
                          setColor(event.target.value as PokemonColor);
                          setResult(null);
                        }}
                      >
                        {pokemonColors.map((option) => (
                          <option value={option} key={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </>
              ) : mode === "pokemon" ? (
                <>
                  <div className="section-heading pokemon-heading">
                    <div>
                      <h2>Choose a Pokémon</h2>
                      <p>Browse {speciesCount.toLocaleString("en-US")} species and their alternate forms.</p>
                    </div>
                  </div>
                  <PokemonSearch
                    label="Search the Pokédex"
                    value={query}
                    onChange={(nextQuery) => {
                      setQuery(nextQuery);
                      setPage(0);
                    }}
                  />
                  <div className="selected-traits" aria-label={`${selected.name} appearance`}>
                    <strong>{selected.name}</strong>
                    <span>Shape: <strong>{selected.shape}</strong></span>
                    <span className="inline-flex items-center gap-1">
                      <span aria-hidden="true" className={`color-swatch ${selected.color.toLowerCase()}`} />
                      Color: <strong>{selected.color}</strong>
                    </span>
                  </div>
                  <div className="pokemon-grid" key={`${query}:${page}`}>
                    {filtered.slice(pageStart, pageEnd).map((p) => (
                      <button
                        className={`pokemon-card ${selected.id === p.id ? "selected" : ""}`}
                        aria-pressed={selected.id === p.id}
                        onClick={() => selectPokemon(p)}
                        key={p.id}
                      >
                        <span className="pokemon-number">{dexNumber(p)}</span>
                        <PokemonSprite id={p.id} name={p.name} />
                        <span className="pokemon-name">{p.name}</span>
                        <span className="mini-types">
                          {p.types.map((type) => (
                            <i className={typeClass[type]} key={type}>
                              {type}
                            </i>
                          ))}
                        </span>
                      </button>
                    ))}
                    {filtered.length === 0 && (
                      <div className="no-results">No Pokémon found. Try another name.</div>
                    )}
                  </div>
                  {filtered.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700">
                      <p role="status">{pageStart + 1}–{pageEnd} of {filtered.length.toLocaleString("en-US")}</p>
                      {filtered.length > pageSize && (
                        <div className="flex gap-2">
                          <button type="button" aria-disabled={page === 0} onClick={() => setPage((current) => Math.max(0, current - 1))} className="min-h-11 rounded-lg border border-slate-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-indigo-600 aria-disabled:text-slate-500">
                            Previous
                          </button>
                          <button type="button" aria-disabled={pageEnd === filtered.length} onClick={() => setPage((current) => Math.min(Math.ceil(filtered.length / pageSize) - 1, current + 1))} className="min-h-11 rounded-lg border border-slate-300 px-3 font-semibold focus-visible:outline-2 focus-visible:outline-indigo-600 aria-disabled:text-slate-500">
                            Next
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="section-heading team-heading gap-3">
                    <div>
                      <h2>Check your team’s defense</h2>
                      <p>Choose up to six Pokémon. You can leave any slot empty.</p>
                    </div>
                    <div className="team-count">
                      <Icon name="users" size={15} /> {selectedTeam.length} / {team.length}
                    </div>
                  </div>
                  <PokemonSearch label="Filter team slot options" value={teamQuery} onChange={setTeamQuery} />
                  {teamQuery.trim() && teamOptions.length === 0 && (
                    <p role="status" className="mb-2 text-sm text-slate-700">No matching Pokémon. Current picks are still available.</p>
                  )}
                  <div className="team-list">
                    {teamSlots.map((member, index) => (
                      <label className="team-slot" key={index}>
                        <span className="slot-number">{index + 1}</span>
                        <span className="team-sprite">
                          {member ? (
                            <PokemonSprite key={member.id} id={member.id} name={member.name} />
                          ) : (
                            <span aria-hidden="true" className="grid h-full place-items-center text-slate-500">
                              <Pokeball small />
                            </span>
                          )}
                        </span>
                        <span className="team-select-wrap">
                          <select
                            value={member?.id ?? 0}
                            aria-label={`Team member ${index + 1}`}
                            onChange={(event) => updateTeamSlot(index, Number(event.target.value))}
                          >
                            <option value={0}>Empty slot</option>
                            {member && !teamOptions.includes(member) && (
                              <option value={member.id}>{member.name} · {dexNumber(member)}</option>
                            )}
                            {teamOptions.map((p) => (
                              <option
                                value={p.id}
                                key={p.id}
                                disabled={team.includes(p.id) && p.id !== member?.id}
                              >
                                {p.name} · {dexNumber(p)}
                              </option>
                            ))}
                          </select>
                        </span>
                        {member && (
                          <span className="team-types">
                            {member.types.map((type) => (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-slate-700" key={type}>
                                <span aria-hidden="true" className={`size-2 rounded-full ${typeClass[type]}`} />
                                {type}
                              </span>
                            ))}
                          </span>
                        )}
                      </label>
                    ))}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-slate-600">
                    Updates as you edit. Uses the type chart only; abilities, items, and moves aren’t factored in.
                  </p>
                </>
              )}

              {mode !== "team" && (
                <>
                  <button className="predict-button" onClick={predict} disabled={predicting}>
                    {predicting ? <span className="spinner" /> : <Pokeball small />}
                    {predicting ? "Analyzing stats..." : "Predict Pokémon type"}
                    {!predicting && <Icon name="arrow" />}
                  </button>
                  <p className="helper">
                    <Icon name="info" size={14} /> Uses trained Extra Trees models from the local Python backend.
                  </p>
                </>
              )}
            </div>

            <div className={`result-side ${result && mode !== "team" ? "has-result" : ""}`} aria-live="polite" aria-busy={mode !== "team" && predicting}>
              <div className="result-glow" />
              {mode === "team" ? (
                selectedTeam.length > 0 ? (
                  <TeamDefense team={selectedTeam} />
                ) : (
                  <div className="result-content">
                    <div className="result-icon">
                      <Icon name="shield" size={28} />
                    </div>
                    <h2>No team members yet</h2>
                    <p className="mt-2 text-sm text-indigo-100">
                      Select at least one Pokémon to see its defensive weaknesses.
                    </p>
                  </div>
                )
              ) : result ? (
                <div className="result-content">
                  <div className="result-icon">
                    <Pokeball />
                  </div>
                  <p className="result-kicker">PREDICTION COMPLETE</p>
                  <h2>{result.label}</h2>
                  <p className="likely">is most likely</p>
                  <div className="result-types">
                    {result.types.map((type) => (
                      <TypePill type={type} key={type} />
                    ))}
                  </div>
                  <p className="mt-3 text-sm text-indigo-100">
                    Type 2 model: {result.hasType2 ? "present" : "not present"} · {result.presenceConfidence.toFixed(1)}% confidence
                  </p>
                  <div className="confidence">
                    <div>
                      <span>Top type · Extra Trees probability</span>
                      <strong>{result.confidence.toFixed(1)}%</strong>
                    </div>
                    <div className="confidence-track">
                      <span style={{ width: `${result.confidence}%` }} />
                    </div>
                  </div>
                  <ProbabilityRanking probabilities={result.probabilities} />
                </div>
              ) : predictionError ? (
                <div className="empty-result">
                  <div className="orbit"><div className="orb-core"><Icon name="info" /></div></div>
                  <h2>Prediction unavailable</h2>
                  <p>{predictionError}</p>
                </div>
              ) : (
                <div className="empty-result">
                  <div className="orbit">
                    <span className="orbit-dot one" />
                    <span className="orbit-dot two" />
                    <div className="orb-core">
                      <Pokeball />
                    </div>
                  </div>
                  <h2>
                    Your prediction
                    <br />
                    will appear here
                  </h2>
                  <p>
                    {mode === "custom"
                      ? "Adjust the stats and appearance traits, then run the model to discover the most likely type."
                      : `Select ${selected.name}, then run the model to predict its type.`}
                  </p>
                  <div className="ready-pill">
                    <span /> Ready to analyze
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="steps" id="how-it-works">
          <div>
            <span className="step-icon">
              <Icon name="flask" />
            </span>
            <p>
              <strong>{mode === "team" ? "1. Choose your lineup" : "1. Provide features"}</strong>
              <small>{mode === "team" ? "Select up to six Pokémon" : "Add stats, body shape, and color"}</small>
            </p>
          </div>
          <Icon name="chevron" />
          <div>
            <span className="step-icon">
              <Icon name="activity" />
            </span>
            <p>
              <strong>{mode === "team" ? "2. Check type matchups" : "2. Model analyzes"}</strong>
              <small>{mode === "team" ? "Both defensive types count" : "Features are compared with learned patterns"}</small>
            </p>
          </div>
          <Icon name="chevron" />
          <div>
            <span className="step-icon">
              <Icon name="sparkles" />
            </span>
            <p>
              <strong>{mode === "team" ? "3. Spot shared weaknesses" : "3. Get prediction"}</strong>
              <small>{mode === "team" ? "See who’s weak and who can cover" : "See the most likely Pokémon type"}</small>
            </p>
          </div>
        </section>
      </main>
      <footer>
        <span>TypeScope</span>
        <span>Machine learning meets the world of Pokémon.</span>
        <span>
          Model v1.4 <i /> 18 types supported
        </span>
      </footer>
    </div>
  );
}

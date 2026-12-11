import { useState } from 'react';
import { ArrowRight, ShieldCheck, Users } from 'lucide-react';
import { SUPERHEROES, type Superhero } from '../shared/gameData';

interface WelcomeViewProps {
  onStartGame: () => void;
  isInGame?: boolean;
}

function HeroPortrait({ hero }: { hero: Superhero }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        className="w-full aspect-square flex flex-col items-center justify-center rounded-xl border border-slate-700/60"
        style={{ background: `radial-gradient(circle at 50% 30%, ${hero.surfaceTint}, #0B1324)` }}
      >
        <span className="font-display text-2xl font-bold tracking-wide" style={{ color: hero.accentHex }}>
          {hero.name}
        </span>
        <span className="mt-1 text-xs text-slate-400">{hero.codename}</span>
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-square overflow-hidden rounded-xl bg-[#0B1324]">
      <img
        src={hero.imagePath}
        alt={`${hero.name} — ${hero.codename}`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070D19]/70 via-transparent to-transparent" />
    </div>
  );
}

export function WelcomeView({ onStartGame, isInGame = false }: WelcomeViewProps) {
  return (
    <div className="mx-auto max-w-6xl space-y-12 pb-16">
      {/* Hero Briefing Section */}
      <section className="rounded-2xl border border-slate-800 bg-[#0D1628] p-8 md:p-12">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide text-amber-400">
              <span>TUMO MUMBAI</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-slate-300">Generative AI Experience</span>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                SUPERHERO DISPATCH
              </h1>
              <p className="font-display text-xl font-semibold text-amber-400">
                Right Hero. Right Mission.
              </p>
            </div>

            <p className="max-w-2xl text-lg leading-relaxed text-slate-200">
              “Welcome to the Mumbai Superhero Control Centre. The city needs your help!”
            </p>

            <p className="max-w-2xl text-base leading-relaxed text-slate-300">
              Mumbai is facing multiple urgent challenges across the city, and six extraordinary superheroes are ready
              to respond. An AI-powered dispatch agent has been assigned to choose the hero for each mission—and you are
              the <strong className="font-semibold text-white">Human Commander</strong> responsible for supervising its
              decisions and making sure Mumbai receives the right help.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={onStartGame}
                className="inline-flex items-center gap-2.5 rounded-xl bg-amber-400 px-6 py-3.5 text-base font-semibold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{isInGame ? 'Return to Missions' : 'Start Game'}</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-slate-800 bg-[#111C33] p-6 space-y-5">
              <div className="flex items-start gap-3.5">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <h2 className="text-sm font-semibold text-white">Your Role: Human Commander</h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">
                    Test live Mumbai missions, observe how the AI dispatch agent thinks, and step in whenever Mumbai
                    needs better decisions.
                  </p>
                </div>
              </div>

              <div className="h-px bg-slate-800" />

              <div className="flex items-start gap-3.5">
                <Users className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
                <div>
                  <h2 className="text-sm font-semibold text-white">Six Specialists on Standby</h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-300">
                    Each superhero brings one distinct special ability—from floodwater control and medical healing to
                    high-speed delivery and data systems.
                  </p>
                </div>
              </div>

              <div className="h-px bg-slate-800" />

              <p className="text-xs leading-relaxed text-slate-400">
                Educational simulation · No technical background needed · Takes about 8–10 minutes
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Superhero Roster Section */}
      <section className="space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Meet the Mumbai Superhero Roster</h2>
            <p className="mt-1 text-sm text-slate-400">
              Study each hero’s special ability before entering the Control Centre.
            </p>
          </div>
          <p className="text-xs text-slate-400">6 Active Responders</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SUPERHEROES.map((hero) => (
            <article
              key={hero.id}
              className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0D1628] p-5 transition-colors hover:border-slate-700"
            >
              <div className="space-y-4">
                <HeroPortrait hero={hero} />

                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-xl font-bold tracking-tight text-white">{hero.name}</h3>
                    <span className="text-xs font-medium" style={{ color: hero.accentHex }}>
                      {hero.codename}
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-medium text-slate-200">
                    Special ability: <span className="text-white">{hero.specialAbility}</span>
                  </p>

                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{hero.description}</p>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="flex justify-center pt-4">
          <button
            type="button"
            onClick={onStartGame}
            className="inline-flex items-center gap-2.5 rounded-xl bg-amber-400 px-7 py-3.5 text-base font-semibold text-slate-950 transition-colors hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{isInGame ? 'Return to Missions' : 'Start Game'}</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </section>
    </div>
  );
}

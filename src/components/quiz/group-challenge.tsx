"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Copy,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useProfile } from "@/components/profile-provider";
import { RankedRound } from "@/components/quiz/ranked-round";
import { getAgeBand } from "@/content/ages";
import {
  createGroup,
  deleteGroupAccount,
  exportGroupData,
  joinGroup,
  loadGroupSession,
  loadLeaderboard,
  logoutGroup,
  requestMagicLink,
  startRankedSession,
  type GroupLeaderboardEntry,
  type GroupLeague,
  type GroupSession,
  type RankedResult,
  type RankedSession,
} from "@/lib/quiz-api";
import { isRankedAgeBand, type RankedAgeBand } from "../../../shared/ranked";

function Leaderboard({
  entries,
  loading,
}: {
  entries: GroupLeaderboardEntry[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="quiz-empty-board" aria-live="polite">
        <p>Loading the group board…</p>
      </div>
    );
  }
  if (entries.length === 0) {
    return (
      <div className="quiz-empty-board">
        <Trophy size={28} />
        <p>No verified rounds yet. The first completed challenge starts the board.</p>
      </div>
    );
  }
  return (
    <ol className="quiz-mini-board quiz-result-board">
      {entries.map((entry, index) => (
        <li key={entry.alias} className={entry.isViewer ? "is-viewer" : ""}>
          <span className="quiz-rank">{index + 1}</span>
          <strong>
            {entry.alias}
            {entry.isViewer ? " · you" : ""}
          </strong>
          <span>{entry.points} pts</span>
        </li>
      ))}
    </ol>
  );
}

function VerifiedResult({
  result,
  league,
  entries,
  loading,
  onReplay,
  onBack,
}: {
  result: RankedResult;
  league: GroupLeague | undefined;
  entries: GroupLeaderboardEntry[];
  loading: boolean;
  onReplay: () => void;
  onBack: () => void;
}) {
  return (
    <div className="quiz-shell quiz-results">
      <section className="quiz-result-hero">
        <span className="quiz-kicker">
          <ShieldCheck size={15} /> Verified group round
        </span>
        <h1>
          Well challenged,
          <br />
          <em>{league?.alias ?? "Explorer"}.</em>
        </h1>
        <div className="quiz-stars" aria-label={`${result.stars} of 3 stars`}>
          {[1, 2, 3].map((star) => (
            <Star
              key={star}
              size={36}
              fill={star <= result.stars ? "currentColor" : "none"}
              className={star <= result.stars ? "is-filled" : ""}
            />
          ))}
        </div>
        <p className="quiz-result-line">
          This score was calculated by the group service, not this device. Correct answers and
          explanations are below.
        </p>
      </section>

      <div className="quiz-result-grid">
        <section className="quiz-result-card">
          <span className="quiz-step-label">Verified round</span>
          <strong className="quiz-score">{result.points}</strong>
          <span className="quiz-score-label">
            points · {result.correct} of {result.total} correct
          </span>
          <div className="quiz-result-stats">
            <div>
              <CheckCircle2 size={18} />
              <strong>{result.correct}/{result.total}</strong>
              <span>correct</span>
            </div>
            <div>
              <Sparkles size={18} />
              <strong>{Math.round(result.accuracy * 100)}%</strong>
              <span>accuracy</span>
            </div>
            <div>
              <Star size={18} />
              <strong>{result.stars}</strong>
              <span>stars</span>
            </div>
          </div>
          <button className="button button-primary" type="button" onClick={onReplay}>
            Play another verified round <ArrowRight size={17} />
          </button>
          <button className="quiz-quiet-button quiz-exit" type="button" onClick={onBack}>
            <ArrowLeft size={15} /> Back to group
          </button>
        </section>

        <section className="quiz-result-card">
          <span className="quiz-step-label">{league?.name ?? "Group"} board</span>
          <Leaderboard entries={entries} loading={loading} />
          <div className="quiz-review-list">
            {result.answers.map((answer, index) => (
              <div
                key={answer.questionId}
                className={answer.correct ? "is-correct" : "is-wrong"}
              >
                <span>{index + 1}</span>
                <p>
                  <strong>{answer.correct ? "Correct" : "Let’s revisit this"}</strong>
                  {answer.explanation}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function GroupChallenge() {
  const { profile, ready } = useProfile();
  const ageId = profile?.ageId;
  const eligible = isRankedAgeBand(ageId);
  const ageBand = eligible ? (ageId as RankedAgeBand) : null;
  const age = ageBand ? getAgeBand(ageBand) : null;

  const [session, setSession] = useState<GroupSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [magicMessage, setMagicMessage] = useState("");
  const [devLink, setDevLink] = useState("");
  const [alias, setAlias] = useState(profile?.nickname ?? "");
  const [groupName, setGroupName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [entries, setEntries] = useState<GroupLeaderboardEntry[]>([]);
  const [boardLoading, setBoardLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ranked, setRanked] = useState<RankedSession | null>(null);
  const [result, setResult] = useState<RankedResult | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState("");

  const selected =
    session?.leagues.find((league) => league.id === selectedId) ?? session?.leagues[0];

  const refreshSession = useCallback(async () => {
    try {
      const next = await loadGroupSession();
      setSession(next);
      setError("");
      if (next.leagues.length > 0) {
        setSelectedId((current) =>
          next.leagues.some((league) => league.id === current) ? current : next.leagues[0].id,
        );
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The group space is unavailable.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ready || !eligible) return;
    // The async loader owns its state updates; this effect only starts the request.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshSession();
  }, [eligible, ready, refreshSession]);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBoardLoading(true);
    loadLeaderboard(selected.id)
      .then((payload) => {
        if (!cancelled) setEntries(payload.leaderboard);
      })
      .catch((caught) => {
        if (!cancelled) {
          setEntries([]);
          setError(caught instanceof Error ? caught.message : "The board could not be loaded.");
        }
      })
      .finally(() => {
        if (!cancelled) setBoardLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  const sendLink = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMagicMessage("");
    setDevLink("");
    try {
      const response = await requestMagicLink(email, consent);
      setMagicMessage(response.message);
      if (response.devLink) setDevLink(response.devLink);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The sign-in link could not be sent.");
    } finally {
      setBusy(false);
    }
  };

  const afterLeague = (league: GroupLeague) => {
    setSession((current) =>
      current
        ? {
            ...current,
            leagues: [league, ...current.leagues.filter((item) => item.id !== league.id)],
          }
        : current,
    );
    setSelectedId(league.id);
    setShowCreate(false);
    setShowJoin(false);
  };

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!ageBand) return;
    setBusy(true);
    setError("");
    try {
      const response = await createGroup({ name: groupName, ageBand, alias });
      afterLeague(response.league);
      setGroupName("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The group could not be created.");
    } finally {
      setBusy(false);
    }
  };

  const join = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!ageBand) return;
    setBusy(true);
    setError("");
    try {
      const response = await joinGroup({ inviteCode, ageBand, alias });
      afterLeague(response.league);
      setInviteCode("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The group could not be joined.");
    } finally {
      setBusy(false);
    }
  };

  const start = async () => {
    if (!selected) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const response = await startRankedSession(selected.id);
      setRanked(response.session);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The challenge could not start.");
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    setBusy(true);
    try {
      await logoutGroup();
      setSession({ authenticated: false, leagues: [] });
      setEntries([]);
      setSelectedId("");
      setResult(null);
      setRanked(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sign out.");
    } finally {
      setBusy(false);
    }
  };

  const submitted = async (verified: RankedResult) => {
    setRanked(null);
    setResult(verified);
    if (selected) {
      try {
        const payload = await loadLeaderboard(selected.id);
        setEntries(payload.leaderboard);
      } catch {
        // The verified result remains visible; the board can refresh later.
      }
    }
  };

  const copyInvite = async () => {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.inviteCode);
      setMagicMessage("Invite code copied.");
    } catch {
      setMagicMessage(`Invite code: ${selected.inviteCode}`);
    }
  };

  const downloadExport = async () => {
    setBusy(true);
    setError("");
    try {
      const data = await exportGroupData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "kids-bible-group-data.json";
      link.click();
      URL.revokeObjectURL(url);
      setMagicMessage("Your group data export has been downloaded.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The export could not be created.");
    } finally {
      setBusy(false);
    }
  };

  const removeAccount = async () => {
    if (deleteConfirm !== "DELETE") {
      setError("Type DELETE before removing the grown-up account.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await deleteGroupAccount();
      setSession({ authenticated: false, leagues: [] });
      setEntries([]);
      setSelectedId("");
      setRanked(null);
      setResult(null);
      setDeleteConfirm("");
      setMagicMessage("The group account and its verified scores were removed.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The account could not be removed.");
    } finally {
      setBusy(false);
    }
  };

  if (ranked && selected) {
    return (
      <RankedRound
        session={ranked}
        alias={selected.alias}
        onExit={() => setRanked(null)}
        onSubmitted={submitted}
      />
    );
  }

  const resultLeague =
    session?.leagues.find((league) => league.id === result?.leagueId) ?? selected;
  if (result && resultLeague) {
    return (
      <VerifiedResult
        result={result}
        league={resultLeague}
        entries={entries}
        loading={boardLoading}
        onReplay={() => {
          setResult(null);
          void start();
        }}
        onBack={() => setResult(null)}
      />
    );
  }

  return (
    <div className="quiz-shell group-shell">
      <section className="quiz-hero group-hero">
        <span className="quiz-kicker">
          <Users size={15} /> Group Challenge
        </span>
        <h1>
          Better together,
          <br />
          <em>verified fairly.</em>
        </h1>
        <p>
          A grown-up opens a private group, players use an alias, and the group service verifies
          every score. Practice remains private and on this device.
        </p>
        <div className="quiz-hero-badges">
          <span>
            <ShieldCheck size={14} /> Server-verified scores
          </span>
          <span>
            <Users size={14} /> Invite-only groups
          </span>
          <span>
            <Sparkles size={14} /> Fresh question sets
          </span>
        </div>
      </section>

      {error && (
        <div className="quiz-service-banner" role="alert">
          <strong>Group space update</strong>
          <p>{error}</p>
          <button
            className="quiz-quiet-button"
            type="button"
            onClick={() => void refreshSession()}
          >
            Try again
          </button>
        </div>
      )}

      {!ready || (eligible && loading) ? (
        <section className="quiz-gate-card group-loading" aria-live="polite">
          <span className="quiz-step-label">Opening the group space</span>
          <p>Checking this device and the verified challenge service…</p>
        </section>
      ) : !eligible ? (
        <section className="quiz-gate-card group-gate-card">
          <span className="quiz-step-label">Ages 9–18</span>
          <h2>Group challenges open at the Adventurer path.</h2>
          <p className="quiz-gate-copy">
            Younger quests stay about wonder, stars, and personal bests, not comparing children.
            Group scores are available for ages 9–18 with a grown-up-managed account.
          </p>
          <Link className="button button-primary" href="/quiz">
            Return to practice <ArrowRight size={17} />
          </Link>
        </section>
      ) : !session?.authenticated ? (
        <div className="quiz-gate-grid">
          <form className="quiz-gate-card" onSubmit={sendLink}>
            <span className="quiz-step-label">Grown-up sign-in</span>
            <h2>Open your group space.</h2>
            <p className="quiz-gate-copy">
              We email a single-use sign-in link. Children do not create accounts, enter email
              addresses, or receive public profiles.
            </p>
            <label className="quiz-field">
              <span>
                <Mail size={15} /> Grown-up email
              </span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                inputMode="email"
                maxLength={254}
                placeholder="you@example.com"
                required
              />
            </label>
            <div className="quiz-privacy">
              <ShieldCheck size={17} />
              <p>
                The email is used only for sign-in and account recovery. It is never shown to
                children or included in leaderboards.
              </p>
            </div>
            <label className="group-consent">
              <input
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                required
              />
              <span>
                I am the grown-up responsible for this group. I will supervise membership and
                aliases, and I acknowledge the group privacy notice.
              </span>
            </label>
            <button
              className="button button-primary quiz-start"
              type="submit"
              disabled={busy || !consent}
            >
              {busy ? "Sending…" : "Email me a sign-in link"} <ArrowRight size={18} />
            </button>
            {magicMessage && (
              <p className="quiz-form-status" role="status">
                {magicMessage}
              </p>
            )}
            {devLink && (
              <a className="quiz-dev-link" href={devLink}>
                Open development sign-in link <ArrowRight size={15} />
              </a>
            )}
          </form>

          <aside className="quiz-side-card">
            <span className="quiz-step-label">{age?.years} private group path</span>
            <h2>What stays private</h2>
            <ul className="quiz-privacy-list">
              <li>
                <ShieldCheck size={16} /> Practice scores never leave this device.
              </li>
              <li>
                <ShieldCheck size={16} /> Group players appear under an approved alias.
              </li>
              <li>
                <ShieldCheck size={16} /> Only group members see that group’s board.
              </li>
              <li>
                <ShieldCheck size={16} /> No ads, public discovery, or direct messages.
              </li>
            </ul>
            <p className="quiz-device-note">
              A grown-up remains responsible for who is invited and for reviewing group aliases.
            </p>
          </aside>
        </div>
      ) : (
        <div className="group-dashboard">
          <div className="group-account-bar">
            <div>
              <span className="quiz-step-label">Signed in as a grown-up</span>
              <strong>{session.guardian?.email}</strong>
            </div>
            <button
              className="quiz-quiet-button"
              type="button"
              onClick={() => void logout()}
              disabled={busy}
            >
              <LogOut size={16} /> Sign out
            </button>
          </div>

          {session.leagues.length === 0 ? (
            <section className="quiz-gate-card group-empty">
              <span className="quiz-step-label">First group</span>
              <h2>Create a private group or join with an invite code.</h2>
              <p className="quiz-gate-copy">
                Groups are separated by age path. Use an alias such as “Brave Falcon” instead of a
                full name.
              </p>
              <div className="quiz-card-actions group-empty-actions">
                <button
                  className="button button-primary"
                  type="button"
                  onClick={() => {
                    setShowCreate(true);
                    setShowJoin(false);
                  }}
                >
                  Create a group
                </button>
                <button
                  className="button button-soft"
                  type="button"
                  onClick={() => {
                    setShowJoin(true);
                    setShowCreate(false);
                  }}
                >
                  Join with a code
                </button>
              </div>
              {showCreate && (
                <form className="group-inline-form" onSubmit={create}>
                  <label className="quiz-field">
                    <span>Group name</span>
                    <input
                      value={groupName}
                      onChange={(event) => setGroupName(event.target.value)}
                      minLength={3}
                      maxLength={48}
                      placeholder="Sunday explorers"
                      required
                    />
                  </label>
                  <label className="quiz-field">
                    <span>Your group alias</span>
                    <input
                      value={alias}
                      onChange={(event) => setAlias(event.target.value)}
                      minLength={2}
                      maxLength={20}
                      placeholder="Brave Falcon"
                      required
                    />
                  </label>
                  <button className="button button-primary" type="submit" disabled={busy}>
                    Create group
                  </button>
                </form>
              )}
              {showJoin && (
                <form className="group-inline-form" onSubmit={join}>
                  <label className="quiz-field">
                    <span>Eight-character invite code</span>
                    <input
                      value={inviteCode}
                      onChange={(event) => setInviteCode(event.target.value.toUpperCase())}
                      minLength={8}
                      maxLength={8}
                      autoCapitalize="characters"
                      placeholder="ABCD2345"
                      required
                    />
                  </label>
                  <label className="quiz-field">
                    <span>Your group alias</span>
                    <input
                      value={alias}
                      onChange={(event) => setAlias(event.target.value)}
                      minLength={2}
                      maxLength={20}
                      placeholder="Brave Falcon"
                      required
                    />
                  </label>
                  <button className="button button-primary" type="submit" disabled={busy}>
                    Join group
                  </button>
                </form>
              )}
            </section>
          ) : (
            <div className="group-grid">
              <section className="quiz-gate-card group-list-card">
                <span className="quiz-step-label">Your groups</span>
                <h2>Choose a challenge space</h2>
                <div className="group-league-list">
                  {session.leagues.map((league) => (
                    <button
                      key={league.id}
                      type="button"
                      className={`group-league ${
                        selected?.id === league.id ? "is-active" : ""
                      }`}
                      onClick={() => setSelectedId(league.id)}
                    >
                      <span>
                        <strong>{league.name}</strong>
                        <small>
                          {league.ageBand} path · {league.memberCount} members
                        </small>
                      </span>
                      {selected?.id === league.id ? (
                        <CheckCircle2 size={18} />
                      ) : (
                        <ArrowRight size={18} />
                      )}
                    </button>
                  ))}
                </div>
                <div className="group-league-actions">
                  <button
                    className="button button-soft"
                    type="button"
                    onClick={() => setShowCreate((value) => !value)}
                  >
                    New group
                  </button>
                  <button
                    className="button button-soft"
                    type="button"
                    onClick={() => setShowJoin((value) => !value)}
                  >
                    Join a group
                  </button>
                </div>
                {showCreate && (
                  <form className="group-inline-form" onSubmit={create}>
                    <label className="quiz-field">
                      <span>Group name</span>
                      <input
                        value={groupName}
                        onChange={(event) => setGroupName(event.target.value)}
                        minLength={3}
                        maxLength={48}
                        placeholder="Sunday explorers"
                        required
                      />
                    </label>
                    <label className="quiz-field">
                      <span>Your group alias</span>
                      <input
                        value={alias}
                        onChange={(event) => setAlias(event.target.value)}
                        minLength={2}
                        maxLength={20}
                        placeholder="Brave Falcon"
                        required
                      />
                    </label>
                    <button className="button button-primary" type="submit" disabled={busy}>
                      Create group
                    </button>
                  </form>
                )}

                {showJoin && (
                  <form className="group-inline-form" onSubmit={join}>
                    <label className="quiz-field">
                      <span>Eight-character invite code</span>
                      <input
                        value={inviteCode}
                        onChange={(event) => setInviteCode(event.target.value.toUpperCase())}
                        minLength={8}
                        maxLength={8}
                        autoCapitalize="characters"
                        placeholder="ABCD2345"
                        required
                      />
                    </label>
                    <label className="quiz-field">
                      <span>Your group alias</span>
                      <input
                        value={alias}
                        onChange={(event) => setAlias(event.target.value)}
                        minLength={2}
                        maxLength={20}
                        placeholder="Brave Falcon"
                        required
                      />
                    </label>
                    <button className="button button-primary" type="submit" disabled={busy}>
                      Join group
                    </button>
                  </form>
                )}

              </section>
              {selected && (
                <aside className="quiz-side-card group-board-card">
                  <span className="quiz-step-label">Selected group</span>
                  <h2>{selected.name}</h2>
                  <div className="group-selected-meta">
                    <span>{selected.alias} · your alias</span>
                    <button
                      className="quiz-invite-copy"
                      type="button"
                      onClick={() => void copyInvite()}
                    >
                      <Copy size={14} /> {selected.inviteCode}
                    </button>
                  </div>
                  <Leaderboard entries={entries} loading={boardLoading} />
                  <button
                    className="button button-primary group-start-button"
                    type="button"
                    onClick={() => void start()}
                    disabled={busy}
                  >
                    {busy ? "Preparing…" : "Start a verified round"} <ArrowRight size={17} />
                  </button>
                  <p className="quiz-device-note">
                    One best verified score per player appears on this group board. Scores are
                    recalculated by the service and never accepted from this browser.
                  </p>
                </aside>
              )}

            </div>
          )}

          <details className="group-privacy-controls">
            <summary>Grown-up data controls</summary>
            <p>
              Export a copy of this guardian’s group account, aliases, consent records, and
              verified scores. Removing the account deletes the groups this guardian owns.
            </p>
            <div className="group-privacy-actions">
              <button className="button button-soft" type="button" onClick={() => void downloadExport()} disabled={busy}>
                Download my group data
              </button>
            </div>
            <label className="quiz-field">
              <span>Type DELETE to remove this group account</span>
              <input
                value={deleteConfirm}
                onChange={(event) => setDeleteConfirm(event.target.value)}
                autoComplete="off"
                placeholder="DELETE"
              />
            </label>
            <button
              className="button group-danger-button"
              type="button"
              onClick={() => void removeAccount()}
              disabled={busy || deleteConfirm !== "DELETE"}
            >
              Remove account and verified scores
            </button>
          </details>

          {magicMessage && (
            <p className="quiz-form-status" role="status">
              {magicMessage}
            </p>
          )}
        </div>
      )}
    </div>
  );
}


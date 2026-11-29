import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiSearch,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiExternalLink,
  FiMaximize2,
  FiStar,
  FiImage,
  FiPlusCircle,
  FiRotateCcw,
  FiHeart,
  FiBookOpen,
  FiLoader,
} from "react-icons/fi";
import { HINATA_GALLERY } from "../hinataData";
import battamizLogo from "../assets/battamizdill-logo.png";
import {
  DEFAULT_HINATA_PROFILE,
  QUICK_CHARACTERS,
  fetchCharacterDetails,
  fetchCharacterImagesPage,
  isHinataQuery,
} from "../utils/characterFetch";
import "./HinataGallery.css";

function CharacterPortrait({ portrait, name, source, fallbackThumb }) {
  const candidates = useMemo(() => {
    const list = [];
    if (portrait && portrait !== "/hinata-logo.png") list.push(portrait);
    if (fallbackThumb) list.push(fallbackThumb);
    list.push(battamizLogo);
    return list;
  }, [portrait, fallbackThumb]);

  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [portrait, name]);

  const currentSrc = candidates[Math.min(idx, candidates.length - 1)];

  return (
    <div className="char-dossier-portrait">
      <img
        key={`${name}-${currentSrc}`}
        src={currentSrc}
        alt={name}
        referrerPolicy="no-referrer"
        loading="eager"
        decoding="async"
        onError={() => {
          setIdx((prev) => (prev + 1 < candidates.length ? prev + 1 : prev));
        }}
      />
      <span className="char-source-badge">{source}</span>
    </div>
  );
}

function LightboxModal({ item, index, total, onClose, onPrev, onNext }) {
  const [displaySrc, setDisplaySrc] = useState(item.thumb || item.fullUrl);
  const [upgrading, setUpgrading] = useState(Boolean(item.fullUrl && item.fullUrl !== item.thumb));

  useEffect(() => {
    let cancelled = false;
    const preview = item.thumb || item.fullUrl;
    setDisplaySrc(preview);

    if (!item.fullUrl || item.fullUrl === preview) {
      setUpgrading(false);
      return undefined;
    }

    setUpgrading(true);
    const hiRes = new Image();
    hiRes.referrerPolicy = "no-referrer";
    hiRes.onload = () => {
      if (!cancelled) {
        setDisplaySrc(item.fullUrl);
        setUpgrading(false);
      }
    };
    hiRes.onerror = () => {
      if (!cancelled) {
        setUpgrading(false);
      }
    };
    hiRes.src = item.fullUrl;

    return () => {
      cancelled = true;
      hiRes.onload = null;
      hiRes.onerror = null;
    };
  }, [item.id, item.thumb, item.fullUrl]);

  return createPortal(
    <div
      className="hinata-lightbox"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
    >
      <div
        className="hinata-lightbox-inner"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="hinata-lb-topbar">
          <span className="hinata-lb-counter">
            {index + 1} / {total}
          </span>
          {upgrading && (
            <span className="hinata-lb-upgrading">
              <FiLoader className="hinata-spin" aria-hidden="true" /> Loading {item.quality}...
            </span>
          )}
          <button
            type="button"
            className="hinata-lb-close"
            onClick={onClose}
            aria-label="Close preview"
          >
            <FiX />
          </button>
        </div>

        <div className="hinata-lb-stage">
          {total > 1 && (
            <button
              type="button"
              className="hinata-lb-nav prev"
              onClick={onPrev}
              aria-label="Previous image"
            >
              <FiChevronLeft />
            </button>
          )}

          <img
            key={item.id}
            src={displaySrc}
            alt={item.title}
            className="hinata-lb-img"
            referrerPolicy="no-referrer"
            onError={(e) => {
              if (e.currentTarget.src !== item.thumb && item.thumb) {
                e.currentTarget.src = item.thumb;
              }
            }}
          />

          {total > 1 && (
            <button
              type="button"
              className="hinata-lb-nav next"
              onClick={onNext}
              aria-label="Next image"
            >
              <FiChevronRight />
            </button>
          )}
        </div>

        <div className="hinata-lb-meta">
          <div className="hinata-lb-meta-text">
            <div className="hinata-lb-badges">
              <span className="hinata-quality-badge ultra">{item.quality}</span>
              <span className="hinata-cat-badge">{item.category}</span>
              <span className="hinata-res-tag">{item.resolution}</span>
            </div>
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </div>
          <a
            href={item.fullUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-dual"
          >
            <FiExternalLink aria-hidden="true" />
            <span>Open Full Resolution</span>
          </a>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function HinataGallery() {
  const [inputValue, setInputValue] = useState("");
  const [activeQuery, setActiveQuery] = useState("Hinata");
  const [profile, setProfile] = useState(DEFAULT_HINATA_PROFILE);
  const [items, setItems] = useState(HINATA_GALLERY);
  const [brokenIds, setBrokenIds] = useState(() => new Set());
  const [nextPage, setNextPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [bioExpanded, setBioExpanded] = useState(false);

  const [category, setCategory] = useState("All");
  const [only2K, setOnly2K] = useState(false);
  const [activeIndex, setActiveIndex] = useState(null);

  const requestIdRef = useRef(0);
  const isDefaultHinata = profile.isDefaultHinata;

  const markBroken = useCallback((id) => {
    setBrokenIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const resetToDefaultHinata = useCallback(() => {
    requestIdRef.current += 1;
    setInputValue("");
    setActiveQuery("Hinata");
    setProfile(DEFAULT_HINATA_PROFILE);
    setItems(HINATA_GALLERY);
    setBrokenIds(new Set());
    setNextPage(1);
    setHasMore(true);
    setCategory("All");
    setOnly2K(false);
    setActiveIndex(null);
    setLoadingSearch(false);
    setLoadingMore(false);
    setBioExpanded(false);
    setStatusMessage("");
  }, []);

  const runCharacterSearch = useCallback(
    async (rawName) => {
      const q = (rawName || "").trim();
      if (isHinataQuery(q)) {
        resetToDefaultHinata();
        return;
      }

      const reqId = ++requestIdRef.current;
      setInputValue(q);
      setActiveQuery(q);
      setLoadingSearch(true);
      setLoadingMore(false);
      setCategory("All");
      setOnly2K(false);
      setActiveIndex(null);
      setBrokenIds(new Set());
      setBioExpanded(false);
      setStatusMessage(`Fetching live character details & 2K artworks for "${q}"...`);

      try {
        const fetchedProfile = await fetchCharacterDetails(q);
        if (requestIdRef.current !== reqId) return;
        setProfile(fetchedProfile);

        const existing = new Set();
        const { items: page1Items, hasMore: moreAvail, resolvedTag } =
          await fetchCharacterImagesPage(fetchedProfile, 1, existing, 1);
        if (requestIdRef.current !== reqId) return;

        if (resolvedTag && !fetchedProfile.booruTag) {
          setProfile((prev) => ({ ...prev, booruTag: resolvedTag }));
        }

        setItems(page1Items);
        setNextPage(2);
        setHasMore(moreAvail || page1Items.length > 0);
        setStatusMessage(
          page1Items.length > 0
            ? `Loaded ${page1Items.length} verified artworks & full profile for ${fetchedProfile.name}.`
            : `Loaded character details for ${fetchedProfile.name}, but no public images matched that query.`,
        );
      } catch {
        if (requestIdRef.current !== reqId) return;
        setStatusMessage(`Could not fetch results for "${q}". Try another name or retry.`);
      } finally {
        if (requestIdRef.current === reqId) {
          setLoadingSearch(false);
        }
      }
    },
    [resetToDefaultHinata],
  );

  const handleFetchMore = useCallback(async () => {
    if (loadingMore || loadingSearch || !hasMore) return;
    const reqId = requestIdRef.current;
    setLoadingMore(true);
    setStatusMessage(`Fetching more ${profile.name} images (Page ${nextPage})...`);

    try {
      const existing = new Set(items.map((it) => (it.fullUrl || it.thumb || "").split("?")[0]));
      let pageToTry = nextPage;
      let added = [];
      let moreAvail = true;

      for (let attempt = 0; attempt < 2; attempt++) {
        const res = await fetchCharacterImagesPage(
          profile,
          pageToTry,
          existing,
          items.length + added.length + 1,
        );
        if (requestIdRef.current !== reqId) return;
        if (res.resolvedTag && !profile.booruTag) {
          setProfile((prev) => ({ ...prev, booruTag: res.resolvedTag }));
        }
        for (const it of res.items) {
          existing.add((it.fullUrl || it.thumb || "").split("?")[0]);
          added.push(it);
        }
        moreAvail = res.hasMore;
        pageToTry += 1;
        if (added.length >= 8 || !moreAvail) break;
      }

      if (added.length > 0) {
        setItems((prev) => [...prev, ...added]);
        setNextPage(pageToTry);
        setHasMore(moreAvail);
        setStatusMessage(`Fetched +${added.length} fresh ${profile.name} images!`);
      } else {
        setHasMore(false);
        setStatusMessage(`All available unique images for ${profile.name} are already loaded.`);
      }
    } catch {
      if (requestIdRef.current !== reqId) return;
      setStatusMessage("Network issue while fetching more images. Click again to retry.");
    } finally {
      if (requestIdRef.current === reqId) {
        setLoadingMore(false);
      }
    }
  }, [hasMore, items, loadingMore, loadingSearch, nextPage, profile]);

  const handleSubmit = (e) => {
    e.preventDefault();
    runCharacterSearch(inputValue);
  };

  const validItems = useMemo(
    () => items.filter((it) => !brokenIds.has(it.id)),
    [items, brokenIds],
  );

  const categories = useMemo(() => {
    const set = new Set(["All"]);
    for (const it of validItems) {
      if (it.category) set.add(it.category);
    }
    return Array.from(set);
  }, [validItems]);

  const filtered = useMemo(() => {
    return validItems.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (only2K && !item.is2K) return false;
      return true;
    });
  }, [validItems, category, only2K]);

  const activeItem =
    activeIndex !== null && filtered[activeIndex] ? filtered[activeIndex] : null;

  useEffect(() => {
    if (activeIndex === null) return;
    if (activeIndex >= filtered.length) {
      setActiveIndex(filtered.length > 0 ? 0 : null);
      return;
    }
    const onKeyDown = (e) => {
      if (e.key === "Escape") setActiveIndex(null);
      else if (e.key === "ArrowRight") {
        setActiveIndex((prev) => (prev + 1) % filtered.length);
      } else if (e.key === "ArrowLeft") {
        setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [activeIndex, filtered.length]);

  const count2K = useMemo(
    () => validItems.filter((item) => item.is2K).length,
    [validItems],
  );

  return (
    <section className="hinata-page">
      {/* Header Banner */}
      <div className="hinata-hero card">
        <div className="hinata-hero-badge">
          <FiStar aria-hidden="true" />
          <span>
            {isDefaultHinata
              ? "Hinata Hyuga × BattamizDill · Midnight 2K Archive"
              : `${profile.name} × BattamizDill · Live Character Archive`}
          </span>
        </div>
        <h2 className="hinata-title">
          {isDefaultHinata
            ? "Hinata Midnight & Character 2K Gallery"
            : `${profile.name} · 2K Art & Dossier`}
        </h2>
        <p className="hinata-subtitle">
          {isDefaultHinata ? (
            <>
              Defaults to <strong>{HINATA_GALLERY.length}</strong> curated{" "}
              <strong>2K / 4K</strong> Hinata Hyuga artworks — or type{" "}
              <strong>any character name</strong> (like <em>Sakura</em>, <em>Naruto</em>,{" "}
              <em>Itachi</em>, <em>Gojo</em>, <em>Nezuko</em>) to fetch live character
              details and unlimited high-res images!
            </>
          ) : (
            <>
              Showing <strong>{validItems.length}</strong> verified live artworks and full
              character details for <strong>{profile.name}</strong>. Use{" "}
              <strong>Fetch More Images</strong> below to load additional pages, or reset
              back to Hinata anytime.
            </>
          )}
        </p>

        <div className="hinata-stats-row">
          <span className="hinata-stat-pill">
            <FiImage aria-hidden="true" /> {validItems.length} Loaded Cards
          </span>
          <span className="hinata-stat-pill cyan">
            ⚡ {count2K} Ultra 2K / 4K Artworks
          </span>
          <span className="hinata-stat-pill red">
            🌸 Showing {filtered.length} Match{filtered.length === 1 ? "" : "es"}
          </span>
          {!isDefaultHinata && (
            <button
              type="button"
              className="hinata-reset-pill"
              onClick={resetToDefaultHinata}
            >
              <FiRotateCcw aria-hidden="true" /> Back to Default Hinata
            </button>
          )}
        </div>
      </div>

      {/* Live Character Search Form */}
      <form className="hinata-controls" onSubmit={handleSubmit}>
        <label className="hinata-search-box">
          <FiSearch aria-hidden="true" />
          <input
            type="search"
            placeholder="Type any name (Sakura, Naruto, Itachi, Gojo, Nezuko, Zero Two...) & press Enter"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            aria-label="Search character name for images and details"
          />
          {inputValue && (
            <button
              type="button"
              className="hinata-clear-btn"
              onClick={resetToDefaultHinata}
              aria-label="Clear search and return to Hinata"
              title="Reset to Hinata"
            >
              <FiX />
            </button>
          )}
        </label>

        <button
          type="submit"
          className="btn btn-dual hinata-fetch-btn"
          disabled={loadingSearch}
        >
          {loadingSearch ? (
            <>
              <FiLoader className="hinata-spin" aria-hidden="true" />
              <span>Fetching...</span>
            </>
          ) : (
            <>
              <FiSearch aria-hidden="true" />
              <span>Fetch Character</span>
            </>
          )}
        </button>

        <button
          type="button"
          className={`chip hinata-2k-toggle ${only2K ? "on" : ""}`}
          onClick={() => {
            setOnly2K((prev) => !prev);
            setActiveIndex(null);
          }}
        >
          {only2K ? "⚡ 2K / 4K Only: ON" : "⚡ Filter 2K / 4K Only"}
        </button>
      </form>

      {/* Quick Character Pills */}
      <div className="hinata-quick-row">
        <span className="hinata-quick-label">Quick Fetch:</span>
        {QUICK_CHARACTERS.map((charName) => {
          const isActive =
            (charName === "Hinata" && isDefaultHinata) ||
            (!isDefaultHinata &&
              activeQuery.toLowerCase() === charName.toLowerCase());
          return (
            <button
              key={charName}
              type="button"
              className={`hinata-quick-pill${isActive ? " active" : ""}`}
              onClick={() => runCharacterSearch(charName)}
              disabled={loadingSearch}
            >
              {charName === "Hinata" ? "🌸 Hinata (Default)" : charName}
            </button>
          );
        })}
      </div>

      {/* Live Character Details Dossier Card */}
      <div className="card char-dossier">
        <CharacterPortrait
          portrait={profile.portrait}
          name={profile.name}
          source={profile.source}
          fallbackThumb={
            validItems.find((it) => it.orientation === "portrait")?.thumb ||
            validItems[0]?.thumb ||
            ""
          }
        />

        <div className="char-dossier-info">
          <div className="char-dossier-top">
            <div>
              <div className="char-name-row">
                <h3>{profile.name}</h3>
                {profile.nativeName && (
                  <span className="char-native">{profile.nativeName}</span>
                )}
              </div>
              {profile.aliases?.length > 0 && (
                <p className="char-aliases">
                  Also known as: {profile.aliases.join(" · ")}
                </p>
              )}
            </div>

            {profile.sourceUrl && (
              <a
                href={profile.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="char-wiki-link"
              >
                <FiBookOpen aria-hidden="true" />
                <span>Full Profile</span>
                <FiExternalLink aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="char-meta-grid">
            {profile.gender && (
              <span className="char-fact">
                <b>Gender:</b> {profile.gender}
              </span>
            )}
            {profile.age && (
              <span className="char-fact">
                <b>Age:</b> {profile.age}
              </span>
            )}
            {profile.birthday && (
              <span className="char-fact">
                <b>Birthday:</b> {profile.birthday}
              </span>
            )}
            {profile.bloodType && (
              <span className="char-fact">
                <b>Blood Type:</b> {profile.bloodType}
              </span>
            )}
            {profile.favorites > 0 && (
              <span className="char-fact fav">
                <FiHeart aria-hidden="true" /> {profile.favorites.toLocaleString()} Favorites
              </span>
            )}
            {profile.highlights?.map((hl) => (
              <span key={`${hl.label}-${hl.value}`} className="char-fact">
                <b>{hl.label}:</b> {hl.value}
              </span>
            ))}
          </div>

          {profile.bio && (
            <p className={`char-bio${bioExpanded ? " expanded" : ""}`}>
              {profile.bio}
            </p>
          )}
          {profile.bio && profile.bio.length > 230 && (
            <button
              type="button"
              className="char-bio-toggle"
              onClick={() => setBioExpanded((prev) => !prev)}
            >
              {bioExpanded ? "Show less" : "Read full character details"}
            </button>
          )}

          {profile.series?.length > 0 && (
            <div className="char-series-row">
              <span className="char-series-label">Appears in:</span>
              {profile.series.map((s) => (
                <span key={s} className="char-series-pill">
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {statusMessage && <div className="hinata-status-bar">{statusMessage}</div>}

      {/* Category Filter Chips */}
      <div className="chips hinata-chips">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`chip${cat === category ? " on" : ""}`}
            onClick={() => {
              setCategory(cat);
              setActiveIndex(null);
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Cards Grid */}
      {loadingSearch ? (
        <div className="hinata-loading-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card hinata-skeleton-card">
              <div className="hinata-skel-media" />
              <div className="hinata-skel-line w70" />
              <div className="hinata-skel-line w95" />
            </div>
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <>
          <div className="hinata-grid">
            {filtered.map((item, idx) => (
              <article
                key={item.id}
                className="card hinata-card"
                onClick={() => setActiveIndex(idx)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveIndex(idx);
                  }
                }}
              >
                <div className={`hinata-card-media ${item.orientation || "landscape"}`}>
                  <img
                    src={item.thumb}
                    alt=""
                    className="hinata-media-backdrop"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    aria-hidden="true"
                  />
                  <img
                    src={item.thumb}
                    alt={item.title}
                    className="hinata-media-full"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      if (!e.currentTarget.dataset.fallbackApplied && item.fullUrl && item.fullUrl !== item.thumb) {
                        e.currentTarget.dataset.fallbackApplied = "1";
                        e.currentTarget.src = item.fullUrl;
                      } else {
                        markBroken(item.id);
                      }
                    }}
                  />
                  <div className="hinata-card-overlay">
                    <span className="hinata-zoom-pill">
                      <FiMaximize2 aria-hidden="true" /> View {item.quality}
                    </span>
                  </div>
                  <span className={`hinata-quality-badge ${item.is2K ? "ultra" : ""}`}>
                    {item.quality}
                  </span>
                  <span className="hinata-cat-badge">{item.category}</span>
                </div>

                <div className="hinata-card-body">
                  <div className="hinata-card-head">
                    <h3>{item.title}</h3>
                    <span className="hinata-card-num">#{String(item.index).padStart(2, "0")}</span>
                  </div>
                  <p className="hinata-card-desc">{item.description}</p>
                  <div className="hinata-card-foot">
                    <span className="hinata-res-tag">{item.resolution}</span>
                    <a
                      href={item.fullUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hinata-open-link"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span>Open Full</span>
                      <FiExternalLink aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Fetch More Images Action Bar */}
          <div className="hinata-load-more-wrap">
            <button
              type="button"
              className="btn btn-dual hinata-load-more-btn"
              onClick={handleFetchMore}
              disabled={loadingMore || !hasMore}
            >
              {loadingMore ? (
                <>
                  <FiLoader className="hinata-spin" aria-hidden="true" />
                  <span>Fetching More {profile.name} Images...</span>
                </>
              ) : hasMore ? (
                <>
                  <FiPlusCircle aria-hidden="true" />
                  <span>Fetch More {profile.name} Images</span>
                </>
              ) : (
                <span>All Available {profile.name} Images Loaded</span>
              )}
            </button>
            <p className="hinata-load-more-hint">
              Currently showing {validItems.length} verified images for{" "}
              <strong>{profile.name}</strong> · Click to load additional pages live.
            </p>
          </div>
        </>
      ) : (
        <div className="empty">
          No images match the current filter for "{profile.name}". Try disabling "2K / 4K Only",
          clicking "Fetch More", or searching another character!
        </div>
      )}

      {/* Fullscreen Portal Lightbox — mounted directly on document.body */}
      {activeItem && (
        <LightboxModal
          item={activeItem}
          index={activeIndex}
          total={filtered.length}
          onClose={() => setActiveIndex(null)}
          onPrev={() => setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length)}
          onNext={() => setActiveIndex((prev) => (prev + 1) % filtered.length)}
        />
      )}
    </section>
  );
}

export default HinataGallery;

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  FiPlus,
  FiSearch,
  FiExternalLink,
  FiStar,
  FiTrash2,
  FiEdit2,
  FiRefreshCw,
  FiImage,
  FiLock,
  FiCheck,
  FiX,
  FiLink,
  FiList,
  FiPlay,
  FiFolder,
  FiFolderPlus,
} from "react-icons/fi";
import { siteApi } from "../utils/siteAuthApi";

const ALPHABET = ["All", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")];
const SUGGESTED_TYPES = ["Anime", "Movies & Shows", "Music", "Gaming", "Documentary", "Tech & AI", "Clips"];
const FOLDER_KINDS = ["Manga", "Video", "Anime", "Image", "Music", "Reading", "Mixed"];

function extractDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "link";
  }
}

function getPlayableMedia(item) {
  if (!item) return null;
  if (item.videoUrl) return { kind: "video", src: item.videoUrl };
  if (item.embedUrl) return { kind: "iframe", src: item.embedUrl };
  const raw = String(item.url || "");
  if (/\.(mp4|webm|mov|m4v|ogv|ogg)(?:[?#].*)?$/i.test(raw)) {
    return { kind: "video", src: raw };
  }
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase();
    let yt = "";
    if (host === "youtu.be") yt = u.pathname.slice(1).split("/")[0];
    else if (host.includes("youtube.com")) {
      yt = u.searchParams.get("v") || (u.pathname.match(/^\/(?:shorts|live|embed)\/([a-zA-Z0-9_-]{6,})/) || [])[1] || "";
    }
    if (yt) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0` };
  } catch {
    // ignore URL parse error
  }
  return null;
}

function makeEmptyRow(defaultFolder = "") {
  return {
    key: `row_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    url: "",
    name: "",
    title: "",
    category: "Anime",
    folder: defaultFolder,
    description: "",
    image: "",
    videoUrl: "",
    favorite: false,
    fetching: false,
  };
}

export default function OwnerVaultPage({ user, onNotify }) {
  const isOwner = user?.role === "owner";

  const [links, setLinks] = useState([]);
  const [savedCategories, setSavedCategories] = useState(SUGGESTED_TYPES);
  const [folders, setFolders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [playingItem, setPlayingItem] = useState(null);
  const [showCatManager, setShowCatManager] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [catSaving, setCatSaving] = useState(false);

  // Folder State
  const [selectedFolder, setSelectedFolder] = useState("ALL"); // ALL | UNFILED | <folderName>
  const [showFolderForm, setShowFolderForm] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderKind, setNewFolderKind] = useState("Manga");
  const [folderSaving, setFolderSaving] = useState(false);
  const [showAssignPanel, setShowAssignPanel] = useState(false);
  const [assignTargetFolder, setAssignTargetFolder] = useState("");
  const [assignSelectedIds, setAssignSelectedIds] = useState([]);

  // Dynamic filters: Type/Category, A-Z Letter, Sort Order, Search Query
  const [selectedType, setSelectedType] = useState("All");
  const [selectedLetter, setSelectedLetter] = useState("All");
  const [sortBy, setSortBy] = useState("az"); // az | za | newest | favorites
  const [searchQuery, setSearchQuery] = useState("");

  // Multi-Link Dynamic Add & Single-Link Edit State
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [rows, setRows] = useState([makeEmptyRow(), makeEmptyRow()]);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [editForm, setEditForm] = useState({
    url: "",
    name: "",
    title: "",
    category: "Anime",
    folder: "",
    description: "",
    image: "",
    videoUrl: "",
    favorite: false,
  });
  const [fetchingAll, setFetchingAll] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadLinks = async () => {
    if (!isOwner) return;
    setLoading(true);
    setError("");
    try {
      const res = await siteApi("vault");
      setLinks(Array.isArray(res.links) ? res.links : []);
      if (Array.isArray(res.categories)) {
        setSavedCategories(res.categories);
      }
      if (Array.isArray(res.folders)) {
        setFolders(res.folders);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOwner) loadLinks();
  }, [isOwner]);

  useEffect(() => {
    if (!playingItem) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setPlayingItem(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playingItem]);

  const allCategoryNames = useMemo(() => {
    const map = new Map();
    for (const c of [...savedCategories, ...links.map((x) => x.category)]) {
      const clean = String(c || "").trim();
      if (!clean) continue;
      if (!map.has(clean.toLowerCase())) map.set(clean.toLowerCase(), clean);
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [savedCategories, links]);

  const categories = useMemo(() => {
    return ["All", "Playable Videos", "Favorites", ...allCategoryNames];
  }, [allCategoryNames]);

  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const item of links) {
      const key = String(item.category || "").toLowerCase();
      if (key) counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [links]);

  const availableLetters = useMemo(() => {
    const set = new Set();
    for (const item of links) {
      const ch = (item.title || item.name || "").trim().slice(0, 1).toUpperCase();
      if (/^[A-Z]$/.test(ch)) set.add(ch);
    }
    return set;
  }, [links]);

  const folderCounts = useMemo(() => {
    const counts = { ALL: links.length, UNFILED: 0 };
    for (const item of links) {
      const fn = String(item.folder || "").trim();
      if (!fn) counts.UNFILED += 1;
      else counts[fn.toLowerCase()] = (counts[fn.toLowerCase()] || 0) + 1;
    }
    return counts;
  }, [links]);

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = links.filter((item) => {
      if (selectedFolder === "UNFILED" && String(item.folder || "").trim()) return false;
      if (
        selectedFolder !== "ALL" &&
        selectedFolder !== "UNFILED" &&
        String(item.folder || "").trim().toLowerCase() !== selectedFolder.toLowerCase()
      ) {
        return false;
      }
      if (selectedType === "Favorites" && !item.favorite) return false;
      if (selectedType === "Playable Videos" && !getPlayableMedia(item)) return false;
      if (
        selectedType !== "All" &&
        selectedType !== "Favorites" &&
        selectedType !== "Playable Videos" &&
        item.category !== selectedType
      ) {
        return false;
      }
      if (selectedLetter !== "All") {
        const first = (item.title || item.name || "").trim().slice(0, 1).toUpperCase();
        if (first !== selectedLetter) return false;
      }
      if (q) {
        const hay = `${item.name || ""} ${item.title} ${item.description} ${item.category} ${item.folder || ""} ${item.url}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === "az") {
      sorted.sort((a, b) => (a.title || "").localeCompare(b.title || "", undefined, { sensitivity: "base" }));
    } else if (sortBy === "za") {
      sorted.sort((a, b) => (b.title || "").localeCompare(a.title || "", undefined, { sensitivity: "base" }));
    } else if (sortBy === "favorites") {
      sorted.sort((a, b) => Number(b.favorite) - Number(a.favorite) || (a.title || "").localeCompare(b.title || ""));
    } else {
      sorted.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    }
    return sorted;
  }, [links, selectedType, selectedLetter, sortBy, searchQuery]);

  const updateRow = (idx, patch) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const fetchRowPreview = async (idx) => {
    const row = rows[idx];
    if (!row?.url?.trim()) {
      setError(`Row #${idx + 1}: Paste a URL first to fetch its image, video & description.`);
      return;
    }
    setError("");
    updateRow(idx, { fetching: true });
    try {
      const res = await siteApi("vault/fetch-meta", {
        method: "POST",
        body: { url: row.url.trim() },
      });
      const m = res.meta || {};
      updateRow(idx, {
        fetching: false,
        url: m.url || row.url,
        name: row.name || m.domain || "",
        title: row.title || m.title || "",
        description: row.description || m.description || "",
        image: row.image || m.image || "",
        videoUrl: row.videoUrl || m.videoUrl || "",
      });
    } catch (err) {
      updateRow(idx, { fetching: false });
      setError(`Row #${idx + 1}: ${err.message}`);
    }
  };

  const fetchAllRowPreviews = async () => {
    const filledIndices = rows
      .map((r, i) => (r.url.trim() ? i : -1))
      .filter((i) => i >= 0);
    if (!filledIndices.length) {
      setError("Enter at least one URL first before fetching previews.");
      return;
    }
    setFetchingAll(true);
    setError("");
    for (const idx of filledIndices) {
      await fetchRowPreview(idx);
    }
    setFetchingAll(false);
    onNotify?.(`Fetched image & video previews for ${filledIndices.length} link(s)!`);
  };

  const handleImportPasteLines = () => {
    const lines = pasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) {
      setError("Paste one or more lines first.");
      return;
    }
    const activeFolder = selectedFolder !== "ALL" && selectedFolder !== "UNFILED" ? selectedFolder : "";
    const parsed = lines.slice(0, 50).map((line) => {
      const parts = line.split(/\s*\|\s*/);
      if (parts.length === 1) return { ...makeEmptyRow(activeFolder), url: parts[0] };
      if (parts.length === 2) return { ...makeEmptyRow(activeFolder), title: parts[0], url: parts[1] };
      if (parts.length === 3) return { ...makeEmptyRow(activeFolder), title: parts[0], url: parts[1], category: parts[2] || "Anime" };
      return {
        ...makeEmptyRow(activeFolder),
        name: parts[0] || "",
        title: parts[1] || parts[0] || "",
        url: parts[2] || "",
        category: parts[3] || "Anime",
        description: parts[4] || "",
        image: parts[5] || "",
        videoUrl: parts[6] || "",
      };
    });
    setRows(parsed);
    setShowPasteBox(false);
    setPasteText("");
    onNotify?.(`Imported ${parsed.length} link row(s)! Click Save All Links when ready.`);
  };

  const resetForm = () => {
    const activeFolder = selectedFolder !== "ALL" && selectedFolder !== "UNFILED" ? selectedFolder : "";
    setEditingId(null);
    setRows([makeEmptyRow(activeFolder), makeEmptyRow(activeFolder)]);
    setShowPasteBox(false);
    setPasteText("");
    setEditForm({
      url: "",
      name: "",
      title: "",
      category: "Anime",
      folder: activeFolder,
      description: "",
      image: "",
      videoUrl: "",
      favorite: false,
    });
    setShowAdd(false);
  };

  const handleSaveMultiple = async (e) => {
    e.preventDefault();
    const validRows = rows.filter((r) => r.url.trim());
    if (!validRows.length) {
      setError("Enter at least one link URL to save.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await siteApi("vault/bulk", {
        method: "POST",
        body: {
          items: validRows.map((r) => ({
            url: r.url.trim(),
            name: r.name.trim(),
            title: r.title.trim(),
            category: r.category.trim() || "Anime",
            folder: (r.folder || "").trim(),
            description: r.description.trim(),
            image: r.image.trim(),
            videoUrl: r.videoUrl.trim(),
            favorite: Boolean(r.favorite),
          })),
        },
      });
      setLinks(res.links || links);
      if (Array.isArray(res.categories)) setSavedCategories(res.categories);
      if (Array.isArray(res.folders)) setFolders(res.folders);
      const warn = res.errors?.length ? ` (${res.errors.length} skipped)` : "";
      onNotify?.(`Added ${res.addedCount} link(s) to Watch Vault!${warn}`);
      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSingleEdit = async (e) => {
    e.preventDefault();
    if (!editingId) return;
    setSaving(true);
    setError("");
    try {
      const res = await siteApi(`vault/${editingId}`, {
        method: "PATCH",
        body: editForm,
      });
      setLinks((prev) => prev.map((x) => (x.id === editingId ? res.link : x)));
      if (Array.isArray(res.categories)) setSavedCategories(res.categories);
      onNotify?.(`Updated "${res.link.title}"`);
      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const fetchEditPreview = async () => {
    if (!editForm.url.trim()) return;
    setFetchingAll(true);
    setError("");
    try {
      const res = await siteApi("vault/fetch-meta", {
        method: "POST",
        body: { url: editForm.url.trim() },
      });
      const m = res.meta || {};
      setEditForm((prev) => ({
        ...prev,
        url: m.url || prev.url,
        name: prev.name || m.domain || "",
        title: m.title || prev.title,
        description: m.description || prev.description,
        image: m.image || prev.image,
        videoUrl: m.videoUrl || prev.videoUrl,
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setFetchingAll(false);
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditForm({
      url: item.url || "",
      name: item.name || "",
      title: item.title || "",
      category: item.category || "Anime",
      folder: item.folder || "",
      description: item.description || "",
      image: item.image || "",
      videoUrl: item.videoUrl || "",
      favorite: Boolean(item.favorite),
    });
    setShowAdd(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleFavorite = async (item) => {
    try {
      const res = await siteApi(`vault/${item.id}`, {
        method: "PATCH",
        body: { favorite: !item.favorite },
      });
      setLinks((prev) => prev.map((x) => (x.id === item.id ? res.link : x)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      setError("Enter a category name to add.");
      return;
    }
    setCatSaving(true);
    setError("");
    try {
      const res = await siteApi("vault/categories", {
        method: "POST",
        body: { name: trimmed },
      });
      if (Array.isArray(res.categories)) setSavedCategories(res.categories);
      const created = res.category || trimmed;
      setNewCategoryName("");
      setSelectedType(created);
      onNotify?.(
        res.alreadyExists
          ? `Category "${created}" already exists — selected!`
          : `Category "${created}" added to Watch Vault!`,
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setCatSaving(false);
    }
  };

  const handleDeleteCategory = async (catName) => {
    const count = categoryCounts[catName.toLowerCase()] || 0;
    const msg = count
      ? `Delete category "${catName}"? Its ${count} link(s) will remain in "Clips".`
      : `Remove empty category "${catName}"?`;
    if (!window.confirm(msg)) return;
    try {
      const res = await siteApi("vault/categories", {
        method: "DELETE",
        body: { name: catName, reassignTo: count ? "Clips" : "" },
      });
      if (Array.isArray(res.categories)) setSavedCategories(res.categories);
      if (Array.isArray(res.links)) setLinks(res.links);
      if (selectedType.toLowerCase() === catName.toLowerCase()) setSelectedType("All");
      onNotify?.(`Removed category "${catName}"`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) {
      setError("Enter a folder name (e.g. Manga Type or Video Type).");
      return;
    }
    setFolderSaving(true);
    setError("");
    try {
      const res = await siteApi("vault/folders", {
        method: "POST",
        body: { name: trimmed, kind: newFolderKind.trim() || "Mixed" },
      });
      if (Array.isArray(res.folders)) setFolders(res.folders);
      const createdName = res.folder?.name || trimmed;
      setNewFolderName("");
      setSelectedFolder(createdName);
      setAssignTargetFolder(createdName);
      onNotify?.(
        res.alreadyExists
          ? `Folder "${createdName}" already exists — opened!`
          : `Created folder "${createdName}" (${newFolderKind})!`,
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setFolderSaving(false);
    }
  };

  const handleDeleteFolder = async (folderObj) => {
    const count = folderCounts[folderObj.name.toLowerCase()] || 0;
    const msg = count
      ? `Delete folder "${folderObj.name}"? Its ${count} link(s) will NOT be deleted — they will become Unfiled and keep their categories.`
      : `Delete empty folder "${folderObj.name}"?`;
    if (!window.confirm(msg)) return;
    try {
      const res = await siteApi("vault/folders", {
        method: "DELETE",
        body: { id: folderObj.id },
      });
      if (Array.isArray(res.folders)) setFolders(res.folders);
      if (Array.isArray(res.links)) setLinks(res.links);
      if (selectedFolder.toLowerCase() === folderObj.name.toLowerCase()) setSelectedFolder("ALL");
      onNotify?.(`Deleted folder "${folderObj.name}"`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleMoveCardToFolder = async (item, folderName) => {
    try {
      const res = await siteApi(`vault/${item.id}`, {
        method: "PATCH",
        body: { folder: folderName },
      });
      setLinks((prev) => prev.map((x) => (x.id === item.id ? res.link : x)));
      if (Array.isArray(res.folders)) setFolders(res.folders);
      onNotify?.(
        folderName
          ? `Moved "${item.title}" to folder "${folderName}"`
          : `Moved "${item.title}" out of folder (Unfiled)`,
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAssignBulkFolder = async (e) => {
    e.preventDefault();
    if (!assignSelectedIds.length) {
      setError("Tick at least 1 link to put inside the folder.");
      return;
    }
    setFolderSaving(true);
    setError("");
    try {
      const res = await siteApi("vault/assign-folder", {
        method: "POST",
        body: { folder: assignTargetFolder, linkIds: assignSelectedIds },
      });
      if (Array.isArray(res.links)) setLinks(res.links);
      if (Array.isArray(res.folders)) setFolders(res.folders);
      onNotify?.(
        assignTargetFolder
          ? `Put ${res.moved} existing link(s) into "${assignTargetFolder}"!`
          : `Unfiled ${res.moved} link(s)!`,
      );
      setAssignSelectedIds([]);
      setShowAssignPanel(false);
      if (assignTargetFolder) setSelectedFolder(assignTargetFolder);
    } catch (err) {
      setError(err.message);
    } finally {
      setFolderSaving(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Remove "${item.title}" from Watch Vault?`)) return;
    try {
      await siteApi(`vault/${item.id}`, { method: "DELETE" });
      setLinks((prev) => prev.filter((x) => x.id !== item.id));
      onNotify?.("Removed link from Vault");
    } catch (err) {
      setError(err.message);
    }
  };

  if (!isOwner) {
    return (
      <section className="manage-page">
        <div className="card manage-gate-card">
          <div style={{ fontSize: "2.2rem", color: "#fbbf24" }}>
            <FiLock />
          </div>
          <h1>Owner-Only Watch Vault</h1>
          <p>
            This private media links hub is strictly restricted to the Website Owner. Sign in with the
            Owner account to view, filter, watch, or add links.
          </p>
          <div className="manage-gate-actions">
            <a href="#auth" className="btn btn-dual">
              Sign In as Owner →
            </a>
            <a href="#home" className="btn ghost">
              Back to Home
            </a>
          </div>
        </div>
      </section>
    );
  }

  const activeMedia = getPlayableMedia(playingItem);

  return (
    <section className="vault-page">
      <datalist id="vault-type-suggestions">
        {allCategoryNames.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>

      <div className="card vault-header">
        <div>
          <span className="role-pill role-owner">👑 OWNER EXCLUSIVE · PRIVATE HUB</span>
          <h1>Owner Watch &amp; Media Vault</h1>
          <p>
            Add single or multiple links with Names, Titles, Categories, auto-fetched full Images &amp;
            playable Videos — play directly on the page or filter A–Z.
          </p>
        </div>

        <div className="vault-header-actions">
          <button
            type="button"
            className="btn btn-dual"
            onClick={() => {
              if (showAdd && !editingId) resetForm();
              else {
                const activeFolder = selectedFolder !== "ALL" && selectedFolder !== "UNFILED" ? selectedFolder : "";
                setEditingId(null);
                setRows([makeEmptyRow(activeFolder), makeEmptyRow(activeFolder)]);
                setShowAdd(true);
              }
            }}
          >
            {showAdd && !editingId ? <FiX /> : <FiPlus />}
            <span>{showAdd && !editingId ? "Close Form" : "Add Multiple Links"}</span>
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => setShowFolderForm((v) => !v)}
          >
            <FiFolderPlus />
            <span>{showFolderForm ? "Close Folder Form" : "Add Folder"}</span>
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              const active = selectedFolder !== "ALL" && selectedFolder !== "UNFILED" ? selectedFolder : folders[0]?.name || "";
              setAssignTargetFolder(active);
              setShowAssignPanel((v) => !v);
            }}
          >
            <FiFolder />
            <span>{showAssignPanel ? "Close Move" : "Put Links in Folder"}</span>
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => setShowCatManager((v) => !v)}
          >
            <FiPlus />
            <span>{showCatManager ? "Close Categories" : "Add Category"}</span>
          </button>
          <button type="button" className="btn ghost" onClick={loadLinks} disabled={loading}>
            <FiRefreshCw className={loading ? "hinata-spin" : ""} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="site-auth-alert err" role="alert">
          <span>{error}</span>
        </div>
      )}

      {/* Folders Bar */}
      <div className="card vault-folders-bar">
        <div className="vault-folders-top">
          <div className="vault-folders-heading">
            <FiFolder />
            <strong>Folders</strong>
            <span>Organize existing links by type (e.g. Manga Type, Video Type) without changing their Categories</span>
          </div>
          <button type="button" className="mini-link-btn" onClick={() => setShowFolderForm((v) => !v)}>
            {showFolderForm ? "Close" : "+ New Folder"}
          </button>
        </div>

        <div className="vault-folders-list">
          <button
            type="button"
            className={`vault-folder-pill ${selectedFolder === "ALL" ? "active" : ""}`}
            onClick={() => setSelectedFolder("ALL")}
          >
            <span>📁 All Links</span>
            <em>{folderCounts.ALL || 0}</em>
          </button>
          <button
            type="button"
            className={`vault-folder-pill ${selectedFolder === "UNFILED" ? "active" : ""}`}
            onClick={() => setSelectedFolder("UNFILED")}
          >
            <span>📥 Unfiled</span>
            <em>{folderCounts.UNFILED || 0}</em>
          </button>

          {folders.map((fld) => {
            const count = folderCounts[fld.name.toLowerCase()] || 0;
            const isActive = selectedFolder.toLowerCase() === fld.name.toLowerCase();
            return (
              <div key={fld.id} className={`vault-folder-chip ${isActive ? "active" : ""}`}>
                <button
                  type="button"
                  className="vault-folder-chip-btn"
                  onClick={() => setSelectedFolder(fld.name)}
                >
                  <FiFolder />
                  <span>{fld.name}</span>
                  {fld.kind && <small>{fld.kind}</small>}
                  <em>{count}</em>
                </button>
                <button
                  type="button"
                  className="vault-folder-chip-del"
                  onClick={() => handleDeleteFolder(fld)}
                  title={`Delete folder ${fld.name}`}
                  aria-label={`Delete folder ${fld.name}`}
                >
                  <FiX />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Folder Form */}
      {showFolderForm && (
        <form className="card vault-cat-card" onSubmit={handleCreateFolder}>
          <div className="vault-add-head">
            <h2>📁 Create New Watch Vault Folder</h2>
            <button type="button" className="mini-link-btn" onClick={() => setShowFolderForm(false)}>
              Close
            </button>
          </div>
          <div className="vault-cat-add-row">
            <input
              type="text"
              placeholder="Folder name (e.g. Manga Type, Video Type, Hentai Clips, Reading...)"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              maxLength={50}
              required
            />
            <select
              className="vault-folder-kind-select"
              value={newFolderKind}
              onChange={(e) => setNewFolderKind(e.target.value)}
              aria-label="Folder content type"
            >
              {FOLDER_KINDS.map((k) => (
                <option key={k} value={k}>
                  Type: {k}
                </option>
              ))}
            </select>
            <button type="submit" className="btn btn-dual" disabled={folderSaving}>
              <FiFolderPlus />
              <span>{folderSaving ? "Creating..." : "Create Folder"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Bulk Assign Existing Links Into Any Folder Without Editing Categories */}
      {showAssignPanel && (
        <form className="card vault-cat-card" onSubmit={handleAssignBulkFolder}>
          <div className="vault-add-head">
            <h2>📥 Put Existing Links into a Folder ({assignSelectedIds.length} selected)</h2>
            <button type="button" className="mini-link-btn" onClick={() => setShowAssignPanel(false)}>
              Close
            </button>
          </div>
          <div className="vault-cat-add-row">
            <select
              className="vault-folder-kind-select"
              value={assignTargetFolder}
              onChange={(e) => setAssignTargetFolder(e.target.value)}
              aria-label="Target folder"
            >
              <option value="">📥 Remove from Folder (Unfiled)</option>
              {folders.map((fld) => (
                <option key={fld.id} value={fld.name}>
                  📁 {fld.name} ({fld.kind || "Mixed"})
                </option>
              ))}
            </select>
            <button type="submit" className="btn btn-dual" disabled={folderSaving || !assignSelectedIds.length}>
              <FiCheck />
              <span>{folderSaving ? "Moving..." : `Put ${assignSelectedIds.length} Link(s) in Folder`}</span>
            </button>
          </div>
          <div className="vault-assign-checklist">
            {links.map((item) => {
              const checked = assignSelectedIds.includes(item.id);
              return (
                <label key={item.id} className={`vault-assign-item ${checked ? "checked" : ""}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      const on = e.target.checked;
                      setAssignSelectedIds((prev) =>
                        on ? [...prev, item.id] : prev.filter((id) => id !== item.id),
                      );
                    }}
                  />
                  <div className="vault-assign-meta">
                    <strong>{item.title}</strong>
                    <span>
                      Category: {item.category} · Folder: {item.folder || "Unfiled"}
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        </form>
      )}

      {showCatManager && (
        <form className="card vault-cat-card" onSubmit={handleAddCategory}>
          <div className="vault-add-head">
            <h2>🏷️ Manage Watch Vault Categories</h2>
            <button type="button" className="mini-link-btn" onClick={() => setShowCatManager(false)}>
              Close
            </button>
          </div>
          <div className="vault-cat-add-row">
            <input
              type="text"
              placeholder="New category name (e.g. Kdrama, Action, Favorites 2, Podcasts...)"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              maxLength={40}
            />
            <button type="submit" className="btn btn-dual" disabled={catSaving}>
              <FiPlus />
              <span>{catSaving ? "Adding..." : "Add Category"}</span>
            </button>
          </div>
          <div className="vault-cat-chips">
            {allCategoryNames.map((cat) => {
              const count = categoryCounts[cat.toLowerCase()] || 0;
              return (
                <span key={cat} className="vault-cat-chip">
                  <button
                    type="button"
                    className="vault-cat-chip-label"
                    onClick={() => setSelectedType(cat)}
                    title={`Filter by ${cat}`}
                  >
                    {cat} <em>({count})</em>
                  </button>
                  <button
                    type="button"
                    className="vault-cat-chip-del"
                    onClick={() => handleDeleteCategory(cat)}
                    title={`Remove category ${cat}`}
                    aria-label={`Remove category ${cat}`}
                  >
                    <FiX />
                  </button>
                </span>
              );
            })}
          </div>
        </form>
      )}

      {/* Single-Link Edit Form */}
      {showAdd && editingId && (
        <form className="card vault-add-card" onSubmit={handleSaveSingleEdit}>
          <div className="vault-add-head">
            <h2>✏️ Edit Vault Link</h2>
            <button type="button" className="mini-link-btn" onClick={resetForm}>
              Cancel
            </button>
          </div>

          <div className="vault-url-fetch-row">
            <label style={{ flex: 1 }}>
              <span>Link / Video Page URL *</span>
              <input
                type="url"
                value={editForm.url}
                onChange={(e) => setEditForm({ ...editForm, url: e.target.value })}
                required
              />
            </label>
            <button
              type="button"
              className="btn ghost vault-fetch-meta-btn"
              onClick={fetchEditPreview}
              disabled={fetchingAll}
            >
              <FiImage />
              <span>{fetchingAll ? "Fetching..." : "Fetch Image & Video"}</span>
            </button>
          </div>

          <div className="vault-form-grid">
            <label>
              <span>Name / Label</span>
              <input
                type="text"
                placeholder="e.g. Studio / Creator / Source Name"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                maxLength={80}
              />
            </label>

            <label>
              <span>Title * (Used for A–Z Filter)</span>
              <input
                type="text"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                maxLength={140}
                required
              />
            </label>

            <label>
              <span>Watch Type / Category *</span>
              <input
                type="text"
                list="vault-type-suggestions"
                value={editForm.category}
                onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                maxLength={40}
                required
              />
            </label>

            <label>
              <span>Folder (optional)</span>
              <select
                value={editForm.folder || ""}
                onChange={(e) => setEditForm({ ...editForm, folder: e.target.value })}
              >
                <option value="">📥 Unfiled (No Folder)</option>
                {folders.map((fld) => (
                  <option key={fld.id} value={fld.name}>
                    📁 {fld.name} ({fld.kind})
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span>Preview Image URL</span>
              <input
                type="url"
                value={editForm.image}
                onChange={(e) => setEditForm({ ...editForm, image: e.target.value })}
                maxLength={500}
              />
            </label>

            <label className="full-span">
              <span>Direct Video File URL (.mp4 / .webm — auto-detected if page has video)</span>
              <input
                type="url"
                placeholder="https://.../video.mp4 (optional — auto-fetched if found)"
                value={editForm.videoUrl}
                onChange={(e) => setEditForm({ ...editForm, videoUrl: e.target.value })}
                maxLength={600}
              />
            </label>

            <label className="full-span">
              <span>Description</span>
              <textarea
                rows={2}
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                maxLength={340}
              />
            </label>
          </div>

          {editForm.image && (
            <div className="vault-preview-strip">
              <img src={editForm.image} alt="Preview" referrerPolicy="no-referrer" />
              <span>Full Preview Thumbnail {editForm.videoUrl ? "· 🎥 Direct Video Attached" : ""}</span>
            </div>
          )}

          <div className="editor-save-bar">
            <label className="editor-toggle-row">
              <input
                type="checkbox"
                checked={Boolean(editForm.favorite)}
                onChange={(e) => setEditForm({ ...editForm, favorite: e.target.checked })}
              />
              <span>⭐ Favorite</span>
            </label>
            <button type="submit" className="btn btn-dual" disabled={saving}>
              <FiCheck />
              <span>{saving ? "Saving..." : "Update Link"}</span>
            </button>
          </div>
        </form>
      )}

      {/* Multi-Link Dynamic Builder Form */}
      {showAdd && !editingId && (
        <form className="card vault-add-card" onSubmit={handleSaveMultiple}>
          <div className="vault-add-head">
            <h2>➕ Add Multiple Links ({rows.filter((r) => r.url.trim()).length} / {rows.length} ready)</h2>
            <div className="vault-add-head-tools">
              <button
                type="button"
                className="btn ghost"
                onClick={() => setShowPasteBox((v) => !v)}
              >
                <FiList />
                <span>{showPasteBox ? "Hide Bulk Paste" : "Quick Paste Lines"}</span>
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={fetchAllRowPreviews}
                disabled={fetchingAll}
              >
                <FiImage />
                <span>{fetchingAll ? "Fetching..." : "Fetch All Previews"}</span>
              </button>
              <button type="button" className="mini-link-btn" onClick={resetForm}>
                Close
              </button>
            </div>
          </div>

          {showPasteBox && (
            <div className="vault-paste-box">
              <p>
                Paste multiple lines (1 per line). Format:{" "}
                <code>Name | Title | https://url | Category | Description | ImageURL | VideoURL</code> (or just{" "}
                <code>Title | https://url</code> / plain URLs):
              </p>
              <textarea
                rows={4}
                placeholder={"Lofi Girl | Midnight Study Beats | https://www.youtube.com/watch?v=jfKfPfyJRdk | Music | Chill stream\nCrunchyroll | Naruto Shippuden | https://www.crunchyroll.com/ | Anime"}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
              />
              <button type="button" className="btn btn-dual" onClick={handleImportPasteLines}>
                Import Lines into Rows ↓
              </button>
            </div>
          )}

          <div className="vault-multi-rows">
            {rows.map((row, idx) => (
              <div key={row.key} className="vault-row-box">
                <div className="vault-row-top">
                  <span className="vault-row-num">Link #{idx + 1}</span>
                  <div className="vault-row-top-actions">
                    <label className="perm-check-pill">
                      <input
                        type="checkbox"
                        checked={row.favorite}
                        onChange={(e) => updateRow(idx, { favorite: e.target.checked })}
                      />
                      <span>⭐ Fav</span>
                    </label>
                    <button
                      type="button"
                      className="ctrl-pill demote"
                      onClick={() => fetchRowPreview(idx)}
                      disabled={row.fetching}
                    >
                      <FiImage />
                      <span>{row.fetching ? "..." : "Fetch Image & Video"}</span>
                    </button>
                    {rows.length > 1 && (
                      <button
                        type="button"
                        className="ctrl-pill danger"
                        onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                        title="Remove this row"
                      >
                        <FiTrash2 />
                      </button>
                    )}
                  </div>
                </div>

                <div className="vault-row-inputs">
                  <input
                    type="text"
                    placeholder="Name (e.g. Channel / Source Name)"
                    value={row.name}
                    onChange={(e) => updateRow(idx, { name: e.target.value })}
                    maxLength={80}
                  />
                  <input
                    type="text"
                    placeholder="Title * (e.g. Episode / Video Title)"
                    value={row.title}
                    onChange={(e) => updateRow(idx, { title: e.target.value })}
                    maxLength={140}
                  />
                  <input
                    type="url"
                    placeholder="Link / Video URL * (https://...)"
                    value={row.url}
                    onChange={(e) => updateRow(idx, { url: e.target.value })}
                  />
                  <input
                    type="text"
                    list="vault-type-suggestions"
                    placeholder="Type / Category (Anime, Music...)"
                    value={row.category}
                    onChange={(e) => updateRow(idx, { category: e.target.value })}
                    maxLength={40}
                  />
                  <select
                    value={row.folder || ""}
                    onChange={(e) => updateRow(idx, { folder: e.target.value })}
                    aria-label="Row folder"
                  >
                    <option value="">📥 Unfiled (No Folder)</option>
                    {folders.map((fld) => (
                      <option key={fld.id} value={fld.name}>
                        📁 {fld.name} ({fld.kind})
                      </option>
                    ))}
                  </select>
                  <input
                    type="url"
                    placeholder="Preview Image URL (auto-fetched if empty)"
                    value={row.image}
                    onChange={(e) => updateRow(idx, { image: e.target.value })}
                    maxLength={500}
                  />
                  <input
                    type="url"
                    placeholder="Direct Video URL .mp4/.webm (optional — auto-fetched)"
                    value={row.videoUrl}
                    onChange={(e) => updateRow(idx, { videoUrl: e.target.value })}
                    maxLength={600}
                  />
                  <input
                    type="text"
                    placeholder="Description (optional — auto-fetched if empty)"
                    value={row.description}
                    onChange={(e) => updateRow(idx, { description: e.target.value })}
                    maxLength={340}
                    style={{ gridColumn: "1 / -1" }}
                  />
                </div>

                {(row.image || row.videoUrl) && (
                  <div className="vault-preview-strip compact">
                    {row.image && <img src={row.image} alt="Row preview" referrerPolicy="no-referrer" />}
                    <span>
                      {row.image ? "Image ready" : ""} {row.videoUrl ? "· 🎥 Playable video detected" : ""}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="editor-save-bar">
            <button
              type="button"
              className="btn ghost"
              onClick={() => {
                const activeFolder = selectedFolder !== "ALL" && selectedFolder !== "UNFILED" ? selectedFolder : "";
                setRows((prev) => (prev.length < 50 ? [...prev, makeEmptyRow(activeFolder)] : prev));
              }}
            >
              <FiPlus />
              <span>Add Another Link Row ({rows.length}/50)</span>
            </button>

            <button type="submit" className="btn btn-dual" disabled={saving}>
              <FiCheck />
              <span>
                {saving
                  ? "Saving & Auto-Fetching..."
                  : `Save All Links (${rows.filter((r) => r.url.trim()).length})`}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Filter Toolbar */}
      <div className="card vault-controls-card">
        <div className="vault-top-filters">
          <label className="manage-search">
            <FiSearch />
            <input
              type="search"
              placeholder="Search name, title, watch type, description or URL..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </label>

          <div className="vault-sort-wrap">
            <span>Sort:</span>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort vault links">
              <option value="az">A → Z (Alphabetical)</option>
              <option value="za">Z → A (Reverse)</option>
              <option value="newest">Newest Added</option>
              <option value="favorites">Favorites First</option>
            </select>
          </div>
        </div>

        <div className="vault-type-row">
          <span className="vault-filter-lbl">Watch Type:</span>
          {categories.map((cat) => {
            const count =
              cat === "All"
                ? links.length
                : cat === "Favorites"
                  ? links.filter((x) => x.favorite).length
                  : cat === "Playable Videos"
                    ? links.filter((x) => Boolean(getPlayableMedia(x))).length
                    : categoryCounts[cat.toLowerCase()] || 0;
            return (
              <button
                key={cat}
                type="button"
                className={`vault-filter-pill ${selectedType === cat ? "active" : ""}`}
                onClick={() => setSelectedType(cat)}
              >
                {cat === "Favorites" ? "⭐ Favorites" : cat === "Playable Videos" ? "🎥 Playable Videos" : cat}{" "}
                <span className="vault-pill-count">{count}</span>
              </button>
            );
          })}
          <button
            type="button"
            className="vault-filter-pill vault-add-cat-pill"
            onClick={() => setShowCatManager((v) => !v)}
          >
            + Category
          </button>
        </div>

        <div className="vault-az-row" role="group" aria-label="Filter links from A to Z">
          <span className="vault-filter-lbl">A–Z:</span>
          {ALPHABET.map((letter) => {
            const hasItems = letter === "All" || availableLetters.has(letter);
            return (
              <button
                key={letter}
                type="button"
                className={`vault-az-btn ${selectedLetter === letter ? "active" : ""} ${!hasItems ? "dim" : ""}`}
                onClick={() => setSelectedLetter(letter)}
              >
                {letter}
              </button>
            );
          })}
        </div>

        <div className="vault-count-strip">
          Showing <strong>{filteredLinks.length}</strong> of <strong>{links.length}</strong> links
          {selectedFolder !== "ALL" && (
            <span className="vault-active-folder-tag">
              in <strong>{selectedFolder === "UNFILED" ? "Unfiled" : `📁 ${selectedFolder}`}</strong>
            </span>
          )}
          {(selectedType !== "All" || selectedLetter !== "All" || selectedFolder !== "ALL" || searchQuery) && (
            <button
              type="button"
              className="mini-link-btn"
              onClick={() => {
                setSelectedFolder("ALL");
                setSelectedType("All");
                setSelectedLetter("All");
                setSearchQuery("");
              }}
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Media Link Cards Grid */}
      {filteredLinks.length === 0 ? (
        <div className="card empty" style={{ padding: 36, textAlign: "center" }}>
          No links match your filter. Click <strong>Add Multiple Links</strong> above or clear filters!
        </div>
      ) : (
        <div className="vault-grid">
          {filteredLinks.map((item) => {
            const media = getPlayableMedia(item);
            return (
              <article key={item.id} className="card vault-card">
                <div className="vault-card-media">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                        if (e.currentTarget.nextSibling) e.currentTarget.nextSibling.style.display = "flex";
                      }}
                    />
                  ) : null}
                  <div className="vault-media-fallback" style={{ display: item.image ? "none" : "flex" }}>
                    <FiLink />
                    <span>{extractDomain(item.url)}</span>
                  </div>
                  <span className="vault-type-badge">
                    {item.category} {media ? "· 🎥 Video" : ""}
                  </span>
                  {media && (
                    <button
                      type="button"
                      className="vault-play-overlay-btn"
                      onClick={() => setPlayingItem(item)}
                      title="Play video right here"
                      aria-label={`Play ${item.title}`}
                    >
                      <FiPlay />
                    </button>
                  )}
                  <button
                    type="button"
                    className={`vault-fav-btn ${item.favorite ? "on" : ""}`}
                    onClick={() => toggleFavorite(item)}
                    title={item.favorite ? "Remove favorite" : "Mark favorite"}
                    aria-label="Toggle favorite"
                  >
                    <FiStar />
                  </button>
                </div>

                <div className="vault-card-body">
                  <div className="vault-card-meta-top">
                    {item.name && <span className="vault-name-pill">{item.name}</span>}
                    <span className="vault-domain">{extractDomain(item.url)}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.description || "Direct watch link saved in Owner Vault."}</p>

                  <div className="vault-card-folder-row">
                    <FiFolder />
                    <select
                      className="vault-card-folder-select"
                      value={item.folder || ""}
                      onChange={(e) => handleMoveCardToFolder(item, e.target.value)}
                      title="Move link to another folder without changing category"
                      aria-label={`Folder for ${item.title}`}
                    >
                      <option value="">📥 Unfiled (No Folder)</option>
                      {folders.map((fld) => (
                        <option key={fld.id} value={fld.name}>
                          📁 {fld.name} ({fld.kind})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="vault-card-actions">
                    {media && (
                      <button
                        type="button"
                        className="btn btn-dual vault-open-btn"
                        onClick={() => setPlayingItem(item)}
                      >
                        <FiPlay />
                        <span>Play Video</span>
                      </button>
                    )}
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={media ? "btn ghost vault-open-link-btn" : "btn btn-dual vault-open-btn"}
                      title="Open original link in new tab"
                    >
                      <span>{media ? "Open" : "Watch / Open"}</span>
                      <FiExternalLink />
                    </a>
                    <button
                      type="button"
                      className="ctrl-pill demote"
                      onClick={() => startEdit(item)}
                      title="Edit link"
                    >
                      <FiEdit2 />
                    </button>
                    <button
                      type="button"
                      className="ctrl-pill danger"
                      onClick={() => handleDelete(item)}
                      title="Delete link"
                    >
                      <FiTrash2 />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Inline Video Player Lightbox Modal */}
      {playingItem &&
        activeMedia &&
        createPortal(
          <div
            className="vault-video-modal"
            role="dialog"
            aria-modal="true"
            aria-label={playingItem.title}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) setPlayingItem(null);
            }}
          >
            <div className="vault-video-box">
              <div className="vault-video-top">
                <div className="vault-video-title-wrap">
                  {playingItem.name && <span className="vault-name-pill">{playingItem.name}</span>}
                  <strong>{playingItem.title}</strong>
                </div>
                <div className="vault-video-top-btns">
                  <a
                    href={playingItem.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mini-link-btn"
                  >
                    Open Source ↗
                  </a>
                  <button
                    type="button"
                    className="cmdk-close"
                    onClick={() => setPlayingItem(null)}
                    aria-label="Close video player"
                  >
                    <FiX />
                  </button>
                </div>
              </div>

              <div className="vault-video-stage">
                {activeMedia.kind === "video" ? (
                  <video
                    key={activeMedia.src}
                    src={activeMedia.src}
                    poster={playingItem.image || undefined}
                    controls
                    autoPlay
                    playsInline
                  />
                ) : (
                  <iframe
                    key={activeMedia.src}
                    src={activeMedia.src}
                    title={playingItem.title}
                    allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                )}
              </div>

              {playingItem.description && (
                <p className="vault-video-desc">{playingItem.description}</p>
              )}
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}

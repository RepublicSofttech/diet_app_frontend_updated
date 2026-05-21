import { useState, useEffect, useRef, type FormEvent } from "react";
import { authService, type Ingredient } from "../services/auth";

const ITEMS_PER_PAGE = 10;

interface IngredientPayload {
  name: string; calories: string; protein: string;
  carbs: string; fat: string; is_vegan: boolean; is_non_vegetarian: boolean;
}

// ── Food Image / Emoji mapper ─────────────────────────────────────────────────
function getFoodEmoji(name: string): string {
  const n = name.toLowerCase();
  const map: [string[], string][] = [
    [["chicken", "murgh", "poultry"], "🍗"],
    [["egg", "anda"], "🥚"],
    [["fish", "salmon", "tuna", "mackerel", "cod", "hilsa", "rohu"], "🐟"],
    [["beef", "mutton", "lamb", "goat", "meat"], "🥩"],
    [["pork", "bacon"], "🥓"],
    [["shrimp", "prawn", "crab", "lobster"], "🦐"],
    [["milk", "doodh", "dairy"], "🥛"],
    [["cheese", "paneer", "cheddar", "mozzarella"], "🧀"],
    [["yogurt", "curd", "dahi"], "🍶"],
    [["butter", "ghee", "makhan"], "🧈"],
    [["rice", "chawal", "basmati", "grain"], "🍚"],
    [["wheat", "flour", "atta", "maida", "bread", "roti"], "🫓"],
    [["oat", "oatmeal"], "🌾"],
    [["pasta", "noodle", "spaghetti"], "🍝"],
    [["banana", "kela"], "🍌"],
    [["apple", "seb"], "🍎"],
    [["orange", "santra"], "🍊"],
    [["mango", "aam"], "🥭"],
    [["grape", "angur"], "🍇"],
    [["strawberry"], "🍓"],
    [["watermelon", "tarbooz"], "🍉"],
    [["lemon", "nimbu", "lime"], "🍋"],
    [["tomato", "tamatar"], "🍅"],
    [["potato", "aloo"], "🥔"],
    [["onion", "pyaz"], "🧅"],
    [["garlic", "lahsun"], "🧄"],
    [["carrot", "gajar"], "🥕"],
    [["spinach", "palak", "kale"], "🥬"],
    [["broccoli"], "🥦"],
    [["cauliflower", "gobhi"], "🥦"],
    [["cucumber", "khira"], "🥒"],
    [["pepper", "shimla mirch", "capsicum"], "🫑"],
    [["corn", "makai"], "🌽"],
    [["pea", "matar"], "🫛"],
    [["mushroom"], "🍄"],
    [["almond", "badam", "cashew", "kaju", "walnut", "nut", "peanut", "groundnut"], "🥜"],
    [["oil", "tel", "olive", "sunflower", "coconut oil"], "🫙"],
    [["sugar", "cheeni", "jaggery", "gur"], "🍬"],
    [["salt", "namak"], "🧂"],
    [["honey", "shahad"], "🍯"],
    [["coffee", "chai", "tea"], "☕"],
    [["water", "paani"], "💧"],
    [["juice"], "🥤"],
    [["dal", "lentil", "bean", "legume", "rajma", "chana", "moong"], "🫘"],
    [["coconut", "nariyal"], "🥥"],
    [["avocado"], "🥑"],
    [["soy", "tofu"], "🌱"],
  ];
  for (const [keys, emoji] of map) {
    if (keys.some(k => n.includes(k))) return emoji;
  }
  return "🥗";
}

function FoodImage({ name, size = 40 }: { name: string; size?: number }) {
  const emoji = getFoodEmoji(name);
  const colors: Record<string, string> = {
    "🍗": "#ff9f43", "🥚": "#ffd32a", "🐟": "#0be881", "🥩": "#ff3f34",
    "🥛": "#d1d8e0", "🧀": "#f9ca24", "🍚": "#ecf0f1", "🌾": "#e1b12c",
    "🍌": "#ffd32a", "🍎": "#ff3f34", "🍊": "#ff9f43", "🥭": "#ff9f43",
    "🍇": "#a29bfe", "🍅": "#ff3f34", "🥔": "#e1b12c", "🧅": "#ffeaa7",
    "🧄": "#f9f9f9", "🥕": "#ff9f43", "🥬": "#0be881", "🥦": "#0be881",
    "🫘": "#e17055", "🥜": "#e1b12c", "🫙": "#fdcb6e", "🧂": "#dfe6e9",
  };
  const bg = colors[emoji] ?? "#6c5ce7";
  return (
    <div style={{
      width: `${size}px`, height: `${size}px`, borderRadius: "12px",
      background: `${bg}22`, border: `1.5px solid ${bg}44`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: `${size * 0.55}px`, flexShrink: 0, transition: "transform 0.2s",
    }}
      onMouseEnter={e => (e.currentTarget.style.transform = "scale(1.1)")}
      onMouseLeave={e => (e.currentTarget.style.transform = "scale(1)")}
    >
      {emoji}
    </div>
  );
}

// ── Smart Action Menu ─────────────────────────────────────────────────────────
function ActionMenu({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const [menuUp, setMenuUp] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (
        menuRef.current && !menuRef.current.contains(e.target as Node) &&
        btnRef.current && !btnRef.current.contains(e.target as Node)
      ) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleToggle = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setMenuUp(window.innerHeight - rect.bottom < 130);
    }
    setOpen(p => !p);
  };

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button ref={btnRef} onClick={handleToggle} style={{
        background: open ? "var(--bg-tertiary)" : "transparent",
        border: `1px solid ${open ? "var(--border)" : "transparent"}`,
        borderRadius: "8px", width: "32px", height: "32px",
        display: "flex", alignItems: "center", justifyContent: "center",
        cursor: "pointer", color: "var(--text-muted)", transition: "all 0.15s",
      }}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <circle cx="9" cy="4"  r="1.5" fill="currentColor"/>
          <circle cx="9" cy="9"  r="1.5" fill="currentColor"/>
          <circle cx="9" cy="14" r="1.5" fill="currentColor"/>
        </svg>
      </button>
      {open && (
        <div ref={menuRef} style={{
          position: "absolute", right: 0, zIndex: 9999,
          ...(menuUp ? { bottom: "calc(100% + 6px)" } : { top: "calc(100% + 6px)" }),
          background: "var(--bg-secondary)", border: "1px solid var(--border)",
          borderRadius: "10px", boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
          minWidth: "140px", overflow: "hidden", animation: "fadeIn 0.12s ease",
        }}>
          <button onClick={() => { setOpen(false); onEdit(); }} className="action-menu-item">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M10 1.5l2.5 2.5M1.5 12.5v-2.5L9 2.5 11.5 5l-7.5 7.5H1.5z"
                stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Edit
          </button>
          <div style={{ height: "1px", background: "var(--border)", margin: "0 10px" }}/>
          <button onClick={() => { setOpen(false); onDelete(); }} className="action-menu-item action-delete">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M2 4h10M5 4V2.5h4V4M3.5 4v8.5h7V4"
                stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function IngredientsPage() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState<IngredientPayload>({
    name: "", calories: "", protein: "", carbs: "", fat: "",
    is_vegan: false, is_non_vegetarian: false,
  });
  const [formError, setFormError] = useState("");
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<Ingredient | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  useEffect(() => { load(); }, [currentPage, searchQuery]);

  const load = async () => {
    setLoading(true); setError("");
    try {
      const data = await authService.fetchIngredients({
        page: currentPage, items_per_page: ITEMS_PER_PAGE,
        ...(searchQuery ? { name: searchQuery } : {}),
      });
      setIngredients(data.results || []); setTotalCount(data.count || 0);
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to load"); }
    finally { setLoading(false); }
  };

  const handleSearch = (e: FormEvent) => { e.preventDefault(); setCurrentPage(1); setSearchQuery(searchInput); };

  const openCreate = () => {
    setEditingId(null);
    setFormData({ name: "", calories: "", protein: "", carbs: "", fat: "", is_vegan: false, is_non_vegetarian: false });
    setFormError(""); setModalOpen(true);
  };

  const openEdit = (ing: Ingredient) => {
    setEditingId(ing.id);
    setFormData({
      name: ing.name, calories: String(ing.calories ?? ""),
      protein: String((ing as any).protein ?? ""), carbs: String((ing as any).carbs ?? ""),
      fat: String((ing as any).fat ?? ""), is_vegan: ing.is_vegan, is_non_vegetarian: ing.is_non_vegetarian,
    });
    setFormError(""); setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) { setFormError("Name is required"); return; }
    if (!formData.calories) { setFormError("Calories is required"); return; }
    setFormError(""); setFormSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(), calories: parseFloat(formData.calories),
        protein: parseFloat(formData.protein) || 0, carbs: parseFloat(formData.carbs) || 0,
        fat: parseFloat(formData.fat) || 0,
        is_vegan: formData.is_vegan, is_non_vegetarian: formData.is_non_vegetarian,
      };
      if (editingId) await authService.updateIngredient(editingId, payload);
      else await authService.createIngredient(payload);
      setModalOpen(false); load();
    } catch (err) { setFormError(err instanceof Error ? err.message : "Error"); }
    finally { setFormSubmitting(false); }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      await authService.deleteIngredient(deleteConfirm.id);
      setDeleteConfirm(null);
      if (ingredients.length === 1 && currentPage > 1) setCurrentPage(currentPage - 1);
      else load();
    } catch { setDeleteConfirm(null); }
    finally { setDeleting(false); }
  };

  const f = (v: string, k: keyof IngredientPayload) => setFormData(prev => ({ ...prev, [k]: v }));

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(4px); } to { opacity:1; transform:translateY(0); } }
        .ing-row:hover .food-img { transform: scale(1.08); }
      `}</style>

      <header className="content-header">
        <div>
          <h1 style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "1.4rem" }}>🥬</span> Ingredients
          </h1>
          <p className="header-subtitle">
            <span className="count-pill">{totalCount} total ingredients</span>
          </p>
        </div>
        <button className="add-btn" onClick={openCreate}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          Add Ingredient
        </button>
      </header>

      <form className="search-bar" onSubmit={handleSearch}>
        <div className="search-input-wrapper">
          <svg className="search-icon" width="18" height="18" viewBox="0 0 18 18" fill="none">
            <circle cx="7.5" cy="7.5" r="5.5" stroke="currentColor" strokeWidth="1.4"/>
            <path d="M12 12l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
          </svg>
          <input type="text" placeholder="Search ingredients by name..."
            value={searchInput} onChange={e => setSearchInput(e.target.value)}/>
          {searchInput && (
            <button type="button" className="search-clear"
              onClick={() => { setSearchInput(""); setSearchQuery(""); setCurrentPage(1); }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          )}
        </div>
        <button type="submit" className="search-submit">Search</button>
      </form>

      <section className="content-section">
        <div className="section-header">
          <h2>All Ingredients</h2>
          <button className="refresh-btn" onClick={load} disabled={loading}>
            <svg className={loading ? "spin" : ""} width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M14 8A6 6 0 114 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              <path d="M14 2v4h-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Refresh
          </button>
        </div>

        {error ? (
          <div className="error-state"><p>{error}</p><button onClick={load}>Retry</button></div>
        ) : loading ? (
          <div className="loading-state">
            <div className="skeleton-row"/><div className="skeleton-row"/><div className="skeleton-row"/>
          </div>
        ) : ingredients.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🥗</div>
            <p>{searchQuery ? `No results for "${searchQuery}"` : "No ingredients yet"}</p>
            {!searchQuery && <button className="add-btn-sm" onClick={openCreate}>Add first ingredient</button>}
          </div>
        ) : (
          <div className="roles-table-wrapper" style={{ overflowX: "auto" }}>
            <table className="roles-table" style={{ tableLayout: "fixed", width: "100%", minWidth: "720px" }}>
              <colgroup>
                <col style={{ width: "56px" }}/>
                <col style={{ width: "200px" }}/>
                <col style={{ width: "100px" }}/>
                <col style={{ width: "85px" }}/>
                <col style={{ width: "75px" }}/>
                <col style={{ width: "65px" }}/>
                <col style={{ width: "80px" }}/>
                <col style={{ width: "60px" }}/>
              </colgroup>
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Ingredient</th>
                  <th style={{ color: "#ffb347" }}>🔥 Calories</th>
                  <th style={{ color: "#4da6ff" }}>💪 Protein</th>
                  <th style={{ color: "#00c48c" }}>🌾 Carbs</th>
                  <th style={{ color: "#a78bfa" }}>🫧 Fat</th>
                  <th>Type</th>
                  <th style={{ textAlign: "center" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map((ing, index) => (
                  <tr key={ing.id} className="ing-row">
                    {/* S.No */}
                    <td className="td-id">{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}</td>

                    {/* Ingredient name + image */}
                    <td style={{ overflow: "hidden" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <FoodImage name={ing.name} size={38}/>
                        <span style={{
                          fontWeight: 600, fontSize: "0.88rem",
                          color: "var(--text-primary)",
                          overflow: "hidden", textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}>
                          {ing.name}
                        </span>
                      </div>
                    </td>

                    {/* Calories */}
                    <td>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: "4px",
                        background: "rgba(255,179,71,0.12)", color: "#ffb347",
                        padding: "3px 8px", borderRadius: "6px",
                        fontSize: "0.82rem", fontWeight: 700,
                        whiteSpace: "nowrap",
                      }}>
                        {ing.calories} kcal
                      </span>
                    </td>

                    {/* Protein */}
                    <td style={{ fontSize: "0.84rem", color: "#4da6ff", fontWeight: 600, whiteSpace: "nowrap" }}>
                      {(ing as any).protein != null ? `${(ing as any).protein}g` : "—"}
                    </td>

                    {/* Carbs */}
                    <td style={{ fontSize: "0.84rem", color: "#00c48c", fontWeight: 600, whiteSpace: "nowrap" }}>
                      {(ing as any).carbs != null ? `${(ing as any).carbs}g` : "—"}
                    </td>

                    {/* Fat */}
                    <td style={{ fontSize: "0.84rem", color: "#a78bfa", fontWeight: 600, whiteSpace: "nowrap" }}>
                      {(ing as any).fat != null ? `${(ing as any).fat}g` : "—"}
                    </td>

                    {/* Type badge */}
                    <td>
                      {ing.is_vegan && (
                        <span className="type-badge vegan">🌱 Vegan</span>
                      )}
                      {ing.is_non_vegetarian && (
                        <span className="type-badge non-veg">🍖 Non-Veg</span>
                      )}
                      {!ing.is_vegan && !ing.is_non_vegetarian && (
                        <span className="type-badge veg">🥗 Veg</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td style={{ textAlign: "center", overflow: "visible" }}>
                      <ActionMenu
                        onEdit={() => openEdit(ing)}
                        onDelete={() => setDeleteConfirm(ing)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={currentPage === 1}
              onClick={() => setCurrentPage(currentPage - 1)}>← Previous</button>
            <div className="page-numbers">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                .reduce<(number | string)[]>((acc, p, i, arr) => {
                  if (i > 0 && typeof arr[i-1] === "number" && (p as number)-(arr[i-1] as number) > 1) acc.push("...");
                  acc.push(p); return acc;
                }, [])
                .map((p, i) => typeof p === "string"
                  ? <span key={`d${i}`} className="page-dots">...</span>
                  : <button key={p} className={`page-num ${currentPage === p ? "active" : ""}`}
                      onClick={() => setCurrentPage(p)}>{p}</button>
                )}
            </div>
            <button className="page-btn" disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(currentPage + 1)}>Next →</button>
          </div>
        )}
      </section>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: "500px" }}>
            <div className="modal-header">
              <h3>
                {editingId
                  ? `✏️ Edit Ingredient`
                  : `✨ Add Ingredient`}
              </h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
            </div>

            {/* Live food preview */}
            {formData.name && (
              <div style={{
                display: "flex", alignItems: "center", gap: "12px",
                margin: "0 1.5rem 0.5rem",
                padding: "0.75rem 1rem",
                background: "var(--bg-tertiary)", borderRadius: "10px",
                border: "1px solid var(--border)",
              }}>
                <FoodImage name={formData.name} size={44}/>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{formData.name}</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    {formData.calories ? `${formData.calories} kcal` : "Enter calories below"}
                  </div>
                </div>
              </div>
            )}

            {formError && (
              <div className="error-banner" style={{ margin: "0 1.5rem" }}>
                <span>{formError}</span>
              </div>
            )}

            <form className="modal-form" onSubmit={handleSubmit}>
              <div className="input-group">
                <label>Ingredient Name</label>
                <div className="input-wrapper">
                  <input type="text" value={formData.name}
                    onChange={e => f(e.target.value, "name")}
                    placeholder="e.g. Oats, Banana, Chicken Breast"
                    autoFocus disabled={formSubmitting} style={{ paddingLeft: "0.9rem" }}/>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                {(["calories", "protein", "carbs", "fat"] as const).map(field => (
                  <div className="input-group" key={field}>
                    <label style={{ textTransform: "capitalize" }}>
                      {field} {field === "calories" ? "(kcal)" : "(g)"}
                    </label>
                    <div className="input-wrapper">
                      <input type="number" step="0.01" min="0"
                        value={formData[field]} onChange={e => f(e.target.value, field)}
                        placeholder="0" disabled={formSubmitting} style={{ paddingLeft: "0.9rem" }}/>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ display: "flex", gap: "12px" }}>
                {([
                  { key: "is_vegan" as const,          label: "🌱 Vegan",   color: "#00c48c" },
                  { key: "is_non_vegetarian" as const, label: "🍖 Non-Veg", color: "#ff6b6b" },
                ]).map(t => (
                  <button key={t.key} type="button"
                    onClick={() => setFormData(p => ({ ...p, [t.key]: !p[t.key] }))}
                    style={{
                      flex: 1, padding: "10px",
                      background: formData[t.key] ? `${t.color}22` : "transparent",
                      border: `1.5px solid ${formData[t.key] ? t.color : "var(--border)"}`,
                      borderRadius: "8px",
                      color: formData[t.key] ? t.color : "var(--text-muted)",
                      fontSize: "0.85rem", fontWeight: 600,
                      cursor: "pointer", transition: "all 0.2s",
                    }}
                  >
                    {formData[t.key] ? "✓ " : ""}{t.label}
                  </button>
                ))}
              </div>

              <div className="modal-actions">
                <button type="button" className="cancel-btn"
                  onClick={() => setModalOpen(false)} disabled={formSubmitting}>Cancel</button>
                <button type="submit" className="submit-btn" disabled={formSubmitting}>
                  {formSubmitting
                    ? <span className="btn-loading"><span className="spinner"/>Saving...</span>
                    : editingId ? "Save Changes" : "Add Ingredient"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🗑️ Delete Ingredient</h3>
              <button className="modal-close" onClick={() => setDeleteConfirm(null)}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div style={{
                display: "flex", alignItems: "center", gap: "14px",
                padding: "1rem", background: "var(--red-muted)", borderRadius: "10px",
              }}>
                <FoodImage name={deleteConfirm.name} size={44}/>
                <div>
                  <p style={{ fontWeight: 700, marginBottom: "4px" }}>{deleteConfirm.name}</p>
                  <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                    This action cannot be undone.
                  </p>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setDeleteConfirm(null)} disabled={deleting}>Cancel</button>
              <button className="delete-btn" onClick={handleDelete} disabled={deleting}>
                {deleting
                  ? <span className="btn-loading"><span className="spinner"/>Deleting...</span>
                  : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
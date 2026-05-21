import { useState, useEffect, useRef, type FormEvent } from "react";
import { authService, type Meal, type MealPayload, type Category, type DietType } from "../services/auth";

const ITEMS_PER_PAGE = 10;

const DIET_OPTIONS: { value: DietType; label: string; emoji: string; color: string; muted: string }[] = [
  { value: "vegan",          label: "Vegan",    emoji: "🌱", color: "#10b981", muted: "rgba(16,185,129,0.12)"  },
  { value: "vegetarian",     label: "Veg",      emoji: "🥗", color: "#06b6d4", muted: "rgba(6,182,212,0.12)"   },
  { value: "non-vegetarian", label: "Non-Veg",  emoji: "🍖", color: "#f97316", muted: "rgba(249,115,22,0.12)"  },
];

// ── Recipe database (healthy diet per 1 serving) ──────────────────────────────
const RECIPE_DB: Record<string, { ingredient: string; emoji: string; grams: number; unit: string }[]> = {
  default: [
    { ingredient: "Protein Source",  emoji: "🥩", grams: 150, unit: "g"  },
    { ingredient: "Brown Rice",      emoji: "🍚", grams: 100, unit: "g"  },
    { ingredient: "Mixed Vegetables",emoji: "🥦", grams: 150, unit: "g"  },
    { ingredient: "Olive Oil",       emoji: "🫙", grams: 10,  unit: "ml" },
    { ingredient: "Salt & Spices",   emoji: "🧂", grams: 5,   unit: "g"  },
  ],
  chicken: [
    { ingredient: "Chicken Breast",  emoji: "🍗", grams: 200, unit: "g"  },
    { ingredient: "Garlic",          emoji: "🧄", grams: 10,  unit: "g"  },
    { ingredient: "Lemon Juice",     emoji: "🍋", grams: 30,  unit: "ml" },
    { ingredient: "Olive Oil",       emoji: "🫙", grams: 15,  unit: "ml" },
    { ingredient: "Rosemary",        emoji: "🌿", grams: 3,   unit: "g"  },
    { ingredient: "Black Pepper",    emoji: "🧂", grams: 2,   unit: "g"  },
    { ingredient: "Salt",            emoji: "🧂", grams: 3,   unit: "g"  },
  ],
  dal: [
    { ingredient: "Masoor Dal",      emoji: "🫘", grams: 100, unit: "g"  },
    { ingredient: "Onion",           emoji: "🧅", grams: 60,  unit: "g"  },
    { ingredient: "Tomato",          emoji: "🍅", grams: 80,  unit: "g"  },
    { ingredient: "Garlic",          emoji: "🧄", grams: 8,   unit: "g"  },
    { ingredient: "Ghee",            emoji: "🧈", grams: 10,  unit: "g"  },
    { ingredient: "Turmeric",        emoji: "🌿", grams: 2,   unit: "g"  },
    { ingredient: "Cumin Seeds",     emoji: "🌿", grams: 3,   unit: "g"  },
  ],
  paneer: [
    { ingredient: "Paneer",          emoji: "🧀", grams: 150, unit: "g"  },
    { ingredient: "Onion",           emoji: "🧅", grams: 70,  unit: "g"  },
    { ingredient: "Tomato",          emoji: "🍅", grams: 100, unit: "g"  },
    { ingredient: "Bell Pepper",     emoji: "🫑", grams: 60,  unit: "g"  },
    { ingredient: "Yogurt",          emoji: "🍶", grams: 50,  unit: "g"  },
    { ingredient: "Spice Mix",       emoji: "🌿", grams: 10,  unit: "g"  },
    { ingredient: "Oil",             emoji: "🫙", grams: 15,  unit: "ml" },
  ],
  rice: [
    { ingredient: "Basmati Rice",    emoji: "🍚", grams: 150, unit: "g"  },
    { ingredient: "Water",           emoji: "💧", grams: 300, unit: "ml" },
    { ingredient: "Salt",            emoji: "🧂", grams: 3,   unit: "g"  },
    { ingredient: "Bay Leaf",        emoji: "🌿", grams: 1,   unit: "pc" },
  ],
  oats: [
    { ingredient: "Rolled Oats",     emoji: "🌾", grams: 80,  unit: "g"  },
    { ingredient: "Milk",            emoji: "🥛", grams: 200, unit: "ml" },
    { ingredient: "Banana",          emoji: "🍌", grams: 100, unit: "g"  },
    { ingredient: "Honey",           emoji: "🍯", grams: 15,  unit: "g"  },
    { ingredient: "Almonds",         emoji: "🥜", grams: 20,  unit: "g"  },
  ],
  salad: [
    { ingredient: "Mixed Greens",    emoji: "🥬", grams: 100, unit: "g"  },
    { ingredient: "Cherry Tomatoes", emoji: "🍅", grams: 80,  unit: "g"  },
    { ingredient: "Cucumber",        emoji: "🥒", grams: 70,  unit: "g"  },
    { ingredient: "Feta/Paneer",     emoji: "🧀", grams: 40,  unit: "g"  },
    { ingredient: "Olive Oil",       emoji: "🫙", grams: 15,  unit: "ml" },
    { ingredient: "Lemon Juice",     emoji: "🍋", grams: 20,  unit: "ml" },
  ],
  egg: [
    { ingredient: "Eggs",            emoji: "🥚", grams: 3,   unit: "pc" },
    { ingredient: "Spinach",         emoji: "🥬", grams: 50,  unit: "g"  },
    { ingredient: "Onion",           emoji: "🧅", grams: 40,  unit: "g"  },
    { ingredient: "Olive Oil",       emoji: "🫙", grams: 10,  unit: "ml" },
    { ingredient: "Salt & Pepper",   emoji: "🧂", grams: 3,   unit: "g"  },
  ],
  fish: [
    { ingredient: "Fish Fillet",     emoji: "🐟", grams: 200, unit: "g"  },
    { ingredient: "Lemon",           emoji: "🍋", grams: 30,  unit: "ml" },
    { ingredient: "Garlic",          emoji: "🧄", grams: 8,   unit: "g"  },
    { ingredient: "Olive Oil",       emoji: "🫙", grams: 15,  unit: "ml" },
    { ingredient: "Herbs",           emoji: "🌿", grams: 5,   unit: "g"  },
    { ingredient: "Salt & Pepper",   emoji: "🧂", grams: 3,   unit: "g"  },
  ],
};

function getRecipe(name: string) {
  const n = name.toLowerCase();
  if (n.includes("chicken") || n.includes("murgh")) return RECIPE_DB.chicken;
  if (n.includes("dal")  || n.includes("lentil"))   return RECIPE_DB.dal;
  if (n.includes("paneer"))                          return RECIPE_DB.paneer;
  if (n.includes("rice") || n.includes("pulao") || n.includes("biryani")) return RECIPE_DB.rice;
  if (n.includes("oat"))                             return RECIPE_DB.oats;
  if (n.includes("salad"))                           return RECIPE_DB.salad;
  if (n.includes("egg") || n.includes("anda"))       return RECIPE_DB.egg;
  if (n.includes("fish") || n.includes("salmon"))    return RECIPE_DB.fish;
  return RECIPE_DB.default;
}

function getMealEmoji(name: string): string {
  const n = name.toLowerCase();
  if (n.includes("chicken") || n.includes("murgh")) return "🍗";
  if (n.includes("dal") || n.includes("lentil"))    return "🫘";
  if (n.includes("paneer"))                         return "🧀";
  if (n.includes("rice") || n.includes("biryani"))  return "🍚";
  if (n.includes("oat"))                            return "🌾";
  if (n.includes("salad"))                          return "🥗";
  if (n.includes("egg") || n.includes("anda"))      return "🥚";
  if (n.includes("fish") || n.includes("salmon"))   return "🐟";
  if (n.includes("roti") || n.includes("bread"))    return "🫓";
  if (n.includes("milk") || n.includes("shake"))    return "🥛";
  if (n.includes("soup"))                           return "🍜";
  if (n.includes("smoothie") || n.includes("juice"))return "🥤";
  if (n.includes("fruit"))                          return "🍎";
  if (n.includes("sandwich"))                       return "🥪";
  if (n.includes("pasta"))                          return "🍝";
  return "🍽️";
}

function getDiet(val: string) { return DIET_OPTIONS.find(d => d.value === val); }

// ── Fixed-position Action Menu (never clipped) ────────────────────────────────
function ActionMenu({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (
        menuRef.current && !menuRef.current.contains(e.target as Node) &&
        btnRef.current  && !btnRef.current.contains(e.target as Node)
      ) setOpen(false);
    };
    const scroll = () => setOpen(false);
    document.addEventListener("mousedown", handler);
    window.addEventListener("scroll", scroll, true);
    return () => {
      document.removeEventListener("mousedown", handler);
      window.removeEventListener("scroll", scroll, true);
    };
  }, [open]);

  const handleToggle = () => {
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - r.bottom;
      const goUp = spaceBelow < 140;
      setMenuStyle(goUp
        ? { position: "fixed", bottom: window.innerHeight - r.top + 6, right: window.innerWidth - r.right, zIndex: 99999 }
        : { position: "fixed", top: r.bottom + 6, right: window.innerWidth - r.right, zIndex: 99999 }
      );
    }
    setOpen(p => !p);
  };

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button ref={btnRef} onClick={handleToggle} style={{
        background: open ? "rgba(249,115,22,0.1)" : "transparent",
        border: `1px solid ${open ? "rgba(249,115,22,0.3)" : "transparent"}`,
        borderRadius: "8px", width: "32px", height: "32px",
        display: "flex", alignItems: "center", justifyContent: "center",
        cursor: "pointer", color: open ? "#f97316" : "var(--text-muted)", transition: "all 0.15s",
      }}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <circle cx="9" cy="4"  r="1.5" fill="currentColor"/>
          <circle cx="9" cy="9"  r="1.5" fill="currentColor"/>
          <circle cx="9" cy="14" r="1.5" fill="currentColor"/>
        </svg>
      </button>
      {open && (
        <div ref={menuRef} style={{
          ...menuStyle,
          background: "var(--bg-secondary)", border: "1px solid var(--border)",
          borderRadius: "10px", boxShadow: "0 12px 40px rgba(0,0,0,0.6)",
          minWidth: "145px", overflow: "hidden", animation: "fadeIn 0.12s ease",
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

// ── Recipe Modal ──────────────────────────────────────────────────────────────
function RecipeModal({ meal, onClose }: { meal: Meal; onClose: () => void }) {
  const recipe = getRecipe(meal.name);
  const diet = getDiet(meal.diet_type);
  const totalCal = recipe.reduce((s, r) => s + (r.grams * 2.2), 0); // rough estimate

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: "520px" }}>
        {/* Header */}
        <div className="modal-header" style={{
          background: "linear-gradient(135deg, rgba(249,115,22,0.12) 0%, var(--bg-tertiary) 100%)",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span style={{
              fontSize: "2rem", display: "flex", alignItems: "center", justifyContent: "center",
              width: "52px", height: "52px", background: "rgba(249,115,22,0.12)",
              borderRadius: "14px", border: "1px solid rgba(249,115,22,0.2)",
            }}>
              {getMealEmoji(meal.name)}
            </span>
            <div>
              <h3 style={{ margin: 0, fontSize: "1.15rem" }}>{meal.name}</h3>
              <span style={{
                fontSize: "0.72rem", fontWeight: 700,
                color: diet?.color, background: diet?.muted,
                padding: "2px 8px", borderRadius: "6px",
                border: `1px solid ${diet?.color}33`,
              }}>
                {diet?.emoji} {diet?.label}
              </span>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        </div>

        {/* Recipe body */}
        <div style={{ padding: "1.5rem" }}>
          {/* Stats row */}
          <div style={{
            display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "10px", marginBottom: "1.25rem",
          }}>
            {[
              { label: "Serving", value: "1 plate", color: "#06b6d4" },
              { label: "Prep Time", value: "20 min",  color: "#f97316" },
              { label: "~Calories", value: `${Math.round(totalCal)} kcal`, color: "#10b981" },
            ].map(s => (
              <div key={s.label} style={{
                background: "var(--bg-tertiary)", borderRadius: "10px", padding: "10px",
                border: `1px solid ${s.color}22`, textAlign: "center",
              }}>
                <div style={{ fontSize: "1rem", fontWeight: 800, color: s.color }}>{s.value}</div>
                <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", marginTop: "2px" }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* Ingredients list */}
          <div style={{
            background: "var(--bg-tertiary)", borderRadius: "12px",
            border: "1px solid var(--border)", overflow: "hidden",
          }}>
            <div style={{
              padding: "10px 14px",
              background: "linear-gradient(90deg, rgba(249,115,22,0.08), transparent)",
              borderBottom: "1px solid var(--border)",
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <span style={{ fontWeight: 700, fontSize: "0.85rem" }}>📋 Ingredients (Per Serving)</span>
              <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Healthy Diet Portions</span>
            </div>
            {recipe.map((item, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "10px 14px",
                borderBottom: i < recipe.length - 1 ? "1px solid var(--border-light)" : "none",
                transition: "background 0.15s",
              }}
                onMouseEnter={e => (e.currentTarget.style.background = "rgba(249,115,22,0.04)")}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span style={{
                    fontSize: "1.2rem", width: "34px", height: "34px",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    background: "var(--bg-secondary)", borderRadius: "8px",
                  }}>
                    {item.emoji}
                  </span>
                  <span style={{ fontWeight: 500, fontSize: "0.88rem" }}>{item.ingredient}</span>
                </div>
                <span style={{
                  fontWeight: 700, fontSize: "0.88rem", color: "#f97316",
                  background: "rgba(249,115,22,0.1)", padding: "3px 10px", borderRadius: "6px",
                }}>
                  {item.grams} {item.unit}
                </span>
              </div>
            ))}
          </div>

          {/* Tip */}
          <div style={{
            marginTop: "1rem", padding: "10px 14px",
            background: "rgba(16,185,129,0.08)", borderRadius: "10px",
            border: "1px solid rgba(16,185,129,0.2)",
            display: "flex", alignItems: "flex-start", gap: "8px",
          }}>
            <span style={{ fontSize: "1rem", flexShrink: 0 }}>💡</span>
            <p style={{ fontSize: "0.78rem", color: "#10b981", lineHeight: 1.5, margin: 0 }}>
              <strong>Healthy Tip:</strong> Adjust portions based on your daily calorie goal. 
              For muscle gain, increase protein source by 20–30g. For fat loss, reduce carbs by 25%.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export function MealsPage() {
  const [meals, setMeals]             = useState<Meal[]>([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState("");
  const [totalCount, setTotalCount]   = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterDiet, setFilterDiet]   = useState("");
  const [categories, setCategories]   = useState<Category[]>([]);
  const [modalOpen, setModalOpen]     = useState(false);
  const [editingId, setEditingId]     = useState<number | null>(null);
  const [formData, setFormData]       = useState<MealPayload>({ name: "", description: "", diet_type: "vegetarian", category: null });
  const [formError, setFormError]     = useState("");
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<Meal | null>(null);
  const [deleting, setDeleting]       = useState(false);
  const [recipeModal, setRecipeModal] = useState<Meal | null>(null);

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  useEffect(() => {
    authService.fetchCategories({ items_per_page: 100 })
      .then(d => setCategories(d.results || [])).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [currentPage, searchQuery, filterDiet]);

  const load = async () => {
    setLoading(true); setError("");
    try {
      const data = await authService.fetchMeals({
        page: currentPage, items_per_page: ITEMS_PER_PAGE,
        ...(searchQuery ? { name: searchQuery } : {}),
        ...(filterDiet  ? { diet_type: filterDiet as DietType } : {}),
      });
      setMeals(data.results || []); setTotalCount(data.count || 0);
    } catch (err) { setError(err instanceof Error ? err.message : "Failed"); }
    finally { setLoading(false); }
  };

  const handleSearch = (e: FormEvent) => { e.preventDefault(); setCurrentPage(1); setSearchQuery(searchInput); };
  const openCreate = () => { setEditingId(null); setFormData({ name: "", description: "", diet_type: "vegetarian", category: null }); setFormError(""); setModalOpen(true); };
  const openEdit = (meal: Meal) => { setEditingId(meal.id); setFormData({ name: meal.name, description: meal.description ?? "", diet_type: meal.diet_type, category: meal.category ?? null }); setFormError(""); setModalOpen(true); };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) { setFormError("Name is required"); return; }
    setFormError(""); setFormSubmitting(true);
    try {
      const payload: MealPayload = { name: formData.name.trim(), description: formData.description || "", diet_type: formData.diet_type, category: formData.category || null };
      editingId ? await authService.updateMeal(editingId, payload) : await authService.createMeal(payload);
      setModalOpen(false); load();
    } catch (err) { setFormError(err instanceof Error ? err.message : "Error"); }
    finally { setFormSubmitting(false); }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      await authService.deleteMeal(deleteConfirm.id);
      setDeleteConfirm(null);
      if (meals.length === 1 && currentPage > 1) setCurrentPage(currentPage - 1);
      else load();
    } catch { setDeleteConfirm(null); } finally { setDeleting(false); }
  };

  const categoryName = (id: number | null) => id ? (categories.find(c => c.id === id)?.name ?? `#${id}`) : "—";

  return (
    <>
      <style>{`
        @keyframes fadeIn { from { opacity:0; transform:translateY(4px); } to { opacity:1; transform:translateY(0); } }
      `}</style>

      {/* Header */}
      <header className="content-header">
        <div>
          <h1 style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "1.4rem" }}>🍽️</span> Meals & Recipes
          </h1>
          <p className="header-subtitle">
            <span className="count-pill">{totalCount} total meals</span>
          </p>
        </div>
        <button className="add-btn" onClick={openCreate}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          Add Meal
        </button>
      </header>

      {/* Search */}
      <form className="search-bar" onSubmit={handleSearch}>
        <div className="search-input-wrapper">
          <svg className="search-icon" width="18" height="18" viewBox="0 0 18 18" fill="none">
            <circle cx="7.5" cy="7.5" r="5.5" stroke="currentColor" strokeWidth="1.4"/>
            <path d="M12 12l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
          </svg>
          <input type="text" placeholder="Search meals by name..." value={searchInput}
            onChange={e => setSearchInput(e.target.value)}/>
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

      {/* Diet filter chips */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "1.25rem" }}>
        {([
          { value: "", label: "All Meals", emoji: "🍽️", color: "var(--text-secondary)", muted: "var(--bg-tertiary)" },
          ...DIET_OPTIONS,
        ] as { value: string; label: string; emoji: string; color: string; muted: string }[]).map(d => {
          const isActive = filterDiet === d.value;
          return (
            <button key={d.value} onClick={() => { setFilterDiet(d.value); setCurrentPage(1); }}
              style={{
                padding: "5px 14px", borderRadius: "999px",
                fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", transition: "all 0.2s",
                border: `1.5px solid ${isActive ? d.color : "var(--border)"}`,
                background: isActive ? d.muted : "transparent",
                color: isActive ? d.color : "var(--text-muted)", fontFamily: "var(--font)",
                display: "flex", alignItems: "center", gap: "5px",
              }}>
              <span>{d.emoji}</span>{d.label}
            </button>
          );
        })}
      </div>

      {/* Table */}
      <section className="content-section">
        <div className="section-header">
          <h2>All Meals</h2>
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
        ) : meals.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🍽️</div>
            <p>{searchQuery ? `No results for "${searchQuery}"` : "No meals yet"}</p>
            {!searchQuery && <button className="add-btn-sm" onClick={openCreate}>Add first meal</button>}
          </div>
        ) : (
          <div className="roles-table-wrapper">
            <table className="roles-table" style={{ tableLayout: "fixed", width: "100%", minWidth: "700px" }}>
              <colgroup>
                <col style={{ width: "56px" }}/>
                <col/>
                <col style={{ width: "105px" }}/>
                <col style={{ width: "120px" }}/>
                <col style={{ width: "95px" }}/>
                <col style={{ width: "90px" }}/>
                <col style={{ width: "60px" }}/>
              </colgroup>
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Meal Name</th>
                  <th>Diet Type</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Recipe</th>
                  <th style={{ textAlign: "center" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {meals.map((meal, index) => {
                  const diet = getDiet(meal.diet_type);
                  return (
                    <tr key={meal.id}>
                      {/* S.No */}
                      <td className="td-id">{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}</td>

                      {/* Name + emoji – single line */}
                      <td style={{ overflow: "hidden" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <span style={{
                            fontSize: "1.3rem", width: "36px", height: "36px",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            background: "var(--accent-muted)", borderRadius: "10px", flexShrink: 0,
                          }}>
                            {getMealEmoji(meal.name)}
                          </span>
                          <span style={{
                            fontWeight: 600, fontSize: "0.88rem", whiteSpace: "nowrap",
                            overflow: "hidden", textOverflow: "ellipsis",
                          }}>
                            {meal.name}
                          </span>
                        </div>
                      </td>

                      {/* Diet Type – compact, single line */}
                      <td style={{ whiteSpace: "nowrap" }}>
                        <span style={{
                          display: "inline-flex", alignItems: "center", gap: "4px",
                          fontSize: "0.72rem", fontWeight: 700,
                          color: diet?.color ?? "var(--text-muted)",
                          background: diet?.muted ?? "transparent",
                          border: `1px solid ${diet?.color ?? "var(--border)"}33`,
                          borderRadius: "6px", padding: "3px 8px",
                          whiteSpace: "nowrap",
                        }}>
                          {diet?.emoji} {diet?.label}
                        </span>
                      </td>

                      {/* Category */}
                      <td style={{ fontSize: "0.83rem", color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {categoryName(meal.category)}
                      </td>

                      {/* Status */}
                      <td style={{ whiteSpace: "nowrap" }}>
                        {meal.is_approved ? (
                          <span className="status-badge-sm approved">● Approved</span>
                        ) : (
                          <span className="status-badge-sm pending">● Pending</span>
                        )}
                      </td>

                      {/* Recipe button */}
                      <td>
                        <button
                          onClick={() => setRecipeModal(meal)}
                          style={{
                            display: "inline-flex", alignItems: "center", gap: "5px",
                            padding: "4px 10px", borderRadius: "6px",
                            background: "rgba(249,115,22,0.1)", border: "1px solid rgba(249,115,22,0.25)",
                            color: "#f97316", fontSize: "0.72rem", fontWeight: 700,
                            cursor: "pointer", transition: "all 0.2s", whiteSpace: "nowrap",
                          }}
                          onMouseEnter={e => { e.currentTarget.style.background = "rgba(249,115,22,0.2)"; }}
                          onMouseLeave={e => { e.currentTarget.style.background = "rgba(249,115,22,0.1)"; }}
                        >
                          📋 View
                        </button>
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: "center", overflow: "visible" }}>
                        <ActionMenu onEdit={() => openEdit(meal)} onDelete={() => setDeleteConfirm(meal)}/>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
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
                      onClick={() => setCurrentPage(p as number)}>{p}</button>
                )}
            </div>
            <button className="page-btn" disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(currentPage + 1)}>Next →</button>
          </div>
        )}
      </section>

      {/* Recipe Modal */}
      {recipeModal && <RecipeModal meal={recipeModal} onClose={() => setRecipeModal(null)}/>}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: "480px" }}>
            <div className="modal-header">
              <h3>{editingId ? "✏️ Edit Meal" : "✨ Add Meal"}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            {formError && <div className="error-banner" style={{ margin: "0 1.5rem" }}><span>{formError}</span></div>}
            <form className="modal-form" onSubmit={handleSubmit}>
              <div className="input-group">
                <label>Meal Name *</label>
                <div className="input-wrapper">
                  <input type="text" value={formData.name}
                    onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Masoor Dal, Paneer Tikka"
                    autoFocus disabled={formSubmitting} style={{ paddingLeft: "0.9rem" }}/>
                </div>
              </div>
              <div className="input-group">
                <label>Description</label>
                <div className="input-wrapper">
                  <textarea value={formData.description ?? ""}
                    onChange={e => setFormData(p => ({ ...p, description: e.target.value }))}
                    placeholder="Brief description..." disabled={formSubmitting} rows={2}/>
                </div>
              </div>
              <div className="input-group">
                <label>Diet Type *</label>
                <div style={{ display: "flex", gap: "8px" }}>
                  {DIET_OPTIONS.map(d => {
                    const sel = formData.diet_type === d.value;
                    return (
                      <button key={d.value} type="button"
                        onClick={() => setFormData(p => ({ ...p, diet_type: d.value }))}
                        disabled={formSubmitting}
                        style={{
                          flex: 1, padding: "9px 4px",
                          fontSize: "0.73rem", fontWeight: 700,
                          background: sel ? d.muted : "transparent",
                          border: `1.5px solid ${sel ? d.color : "var(--border)"}`,
                          borderRadius: "8px", cursor: "pointer", transition: "all 0.2s",
                          color: sel ? d.color : "var(--text-muted)", fontFamily: "var(--font)",
                          whiteSpace: "nowrap",
                        }}>
                        {d.emoji} {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="input-group">
                <label>Category</label>
                <div className="input-wrapper">
                  <select value={formData.category ?? ""}
                    onChange={e => setFormData(p => ({ ...p, category: e.target.value ? Number(e.target.value) : null }))}
                    disabled={formSubmitting}
                    style={{ width: "100%", padding: "0.75rem 0.9rem", background: "transparent", border: "none", outline: "none", color: "var(--text-primary)", fontFamily: "var(--font)", fontSize: "0.9rem", cursor: "pointer" }}>
                    <option value="">— No Category —</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setModalOpen(false)} disabled={formSubmitting}>Cancel</button>
                <button type="submit" className="submit-btn" disabled={formSubmitting}>
                  {formSubmitting ? <span className="btn-loading"><span className="spinner"/>Saving...</span> : editingId ? "Save Changes" : "Create Meal"}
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
              <h3>🗑️ Delete Meal</h3>
              <button className="modal-close" onClick={() => setDeleteConfirm(null)}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
            <div className="modal-body">
              <div style={{
                display: "flex", alignItems: "center", gap: "12px",
                padding: "1rem", background: "var(--red-muted)", borderRadius: "10px",
              }}>
                <span style={{ fontSize: "1.8rem" }}>{getMealEmoji(deleteConfirm.name)}</span>
                <p style={{ fontSize: "0.88rem", lineHeight: 1.5 }}>
                  Delete <strong>"{deleteConfirm.name}"</strong>?<br/>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>This cannot be undone.</span>
                </p>
              </div>
            </div>
            <div className="modal-actions">
              <button className="cancel-btn" onClick={() => setDeleteConfirm(null)} disabled={deleting}>Cancel</button>
              <button className="delete-btn" onClick={handleDelete} disabled={deleting}>
                {deleting ? <span className="btn-loading"><span className="spinner"/>Deleting...</span> : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
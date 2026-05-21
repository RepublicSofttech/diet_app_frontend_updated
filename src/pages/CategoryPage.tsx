import { useState, useEffect, useRef, type FormEvent } from "react";
import { authService, type Category } from "../services/auth";

const ITEMS_PER_PAGE = 10;

// ── Fixed-Position Action Menu (never goes off screen) ────────────────────────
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
        btnRef.current && !btnRef.current.contains(e.target as Node)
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
    <div style={{ display: "inline-block" }}>
      <button ref={btnRef} onClick={handleToggle} style={{
        background: open ? "rgba(108,92,231,0.12)" : "transparent",
        border: `1px solid ${open ? "rgba(108,92,231,0.3)" : "transparent"}`,
        borderRadius: "8px", width: "32px", height: "32px",
        display: "flex", alignItems: "center", justifyContent: "center",
        cursor: "pointer", color: open ? "var(--accent)" : "var(--text-muted)", transition: "all 0.15s",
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

function CategoryIcon({ name }: { name: string }) {
  const n = name.toLowerCase();
  let emoji = "🍽️";
  if (n.includes("veg") && !n.includes("non")) emoji = "🥗";
  if (n.includes("non") || n.includes("meat") || n.includes("chicken")) emoji = "🍖";
  if (n.includes("breakfast") || n.includes("morning")) emoji = "🌅";
  if (n.includes("lunch")) emoji = "☀️";
  if (n.includes("dinner") || n.includes("night")) emoji = "🌙";
  if (n.includes("snack")) emoji = "🍿";
  if (n.includes("fruit")) emoji = "🍎";
  if (n.includes("drink") || n.includes("juice")) emoji = "🥤";
  if (n.includes("dairy") || n.includes("milk")) emoji = "🥛";
  if (n.includes("grain") || n.includes("rice")) emoji = "🌾";
  if (n.includes("vegan")) emoji = "🌱";
  if (n.includes("tea") || n.includes("coffee")) emoji = "☕";
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      width: "36px", height: "36px", borderRadius: "10px",
      background: "linear-gradient(135deg, rgba(108,92,231,0.18), rgba(108,92,231,0.06))",
      border: "1px solid rgba(108,92,231,0.2)",
      fontSize: "1.1rem", flexShrink: 0,
    }}>{emoji}</span>
  );
}

export function CategoryPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<"create" | "edit">("create");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formName, setFormName] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formError, setFormError] = useState("");
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
  useEffect(() => { loadCategories(); }, [currentPage, searchQuery]);

  const loadCategories = async () => {
    setLoading(true); setError("");
    try {
      const data = await authService.fetchCategories({
        page: currentPage, items_per_page: ITEMS_PER_PAGE,
        ...(searchQuery ? { name: searchQuery } : {}),
      });
      setCategories(data.results || []); setTotalCount(data.count || 0);
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to load"); }
    finally { setLoading(false); }
  };

  const handleSearch = (e: FormEvent) => { e.preventDefault(); setCurrentPage(1); setSearchQuery(searchInput); };
  const openCreateModal = () => { setModalMode("create"); setEditingCategory(null); setFormName(""); setFormDesc(""); setFormError(""); setModalOpen(true); };
  const openEditModal = (cat: Category) => { setModalMode("edit"); setEditingCategory(cat); setFormName(cat.name); setFormDesc(cat.description); setFormError(""); setModalOpen(true); };
  const closeModal = () => { setModalOpen(false); setEditingCategory(null); };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) { setFormError("Name is required"); return; }
    setFormError(""); setFormSubmitting(true);
    try {
      if (modalMode === "create") await authService.createCategory({ name: formName.trim(), description: formDesc.trim() });
      else if (editingCategory) await authService.updateCategory(editingCategory.id, { name: formName.trim(), description: formDesc.trim() });
      closeModal(); loadCategories();
    } catch (err) { setFormError(err instanceof Error ? err.message : "Operation failed"); }
    finally { setFormSubmitting(false); }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return; setDeleting(true);
    try {
      await authService.deleteCategory(deleteConfirm.id); setDeleteConfirm(null);
      if (categories.length === 1 && currentPage > 1) setCurrentPage(currentPage - 1);
      else loadCategories();
    } catch (err) { setError(err instanceof Error ? err.message : "Delete failed"); setDeleteConfirm(null); }
    finally { setDeleting(false); }
  };

  return (
    <>
      <style>{`@keyframes fadeIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}`}</style>

      <header className="content-header">
        <div>
          <h1 style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontSize: "1.4rem" }}>🗂️</span> Categories
          </h1>
          <p className="header-subtitle"><span className="count-pill">{totalCount} total categories</span></p>
        </div>
        <button className="add-btn" onClick={openCreateModal}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          Add Category
        </button>
      </header>

      <form className="search-bar" onSubmit={handleSearch}>
        <div className="search-input-wrapper">
          <svg className="search-icon" width="18" height="18" viewBox="0 0 18 18" fill="none">
            <circle cx="7.5" cy="7.5" r="5.5" stroke="currentColor" strokeWidth="1.4"/>
            <path d="M12 12l4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
          </svg>
          <input type="text" placeholder="Search categories..." value={searchInput} onChange={e => setSearchInput(e.target.value)}/>
          {searchInput && (
            <button type="button" className="search-clear" onClick={() => { setSearchInput(""); setSearchQuery(""); setCurrentPage(1); }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
            </button>
          )}
        </div>
        <button type="submit" className="search-submit">Search</button>
      </form>

      <section className="content-section">
        <div className="section-header">
          <h2>All Categories</h2>
          <button className="refresh-btn" onClick={loadCategories} disabled={loading}>
            <svg className={loading ? "spin" : ""} width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M14 8A6 6 0 114 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
              <path d="M14 2v4h-4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Refresh
          </button>
        </div>

        {error ? (
          <div className="error-state"><p>{error}</p><button onClick={loadCategories}>Retry</button></div>
        ) : loading ? (
          <div className="loading-state"><div className="skeleton-row"/><div className="skeleton-row"/><div className="skeleton-row"/></div>
        ) : categories.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: "3.5rem", marginBottom: "1rem" }}>🗂️</div>
            <p style={{ marginBottom: "0.5rem" }}>{searchQuery ? `No results for "${searchQuery}"` : "No categories yet"}</p>
            {!searchQuery && <button className="add-btn-sm" onClick={openCreateModal}>Create your first category</button>}
          </div>
        ) : (
          <div className="roles-table-wrapper">
            <table className="roles-table" style={{ tableLayout: "fixed", width: "100%" }}>
              <colgroup>
                <col style={{ width: "64px" }}/>
                <col style={{ width: "240px" }}/>
                <col/>
                <col style={{ width: "72px" }}/>
              </colgroup>
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Name</th>
                  <th>Description</th>
                  <th style={{ textAlign: "center" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                
                {categories.map((cat, index) => (
                  <tr key={cat.id}>
                    <td className="td-id">{(currentPage - 1) * ITEMS_PER_PAGE + index + 1}</td>
                    <td style={{ overflow: "hidden" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <CategoryIcon name={cat.name}/>
                        <span className="role-badge" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "170px", display: "inline-block" }}>
                          {cat.name}
                        </span>
                      </div>
                    </td>
                    <td className="td-desc">
                      {cat.description || <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>No description</span>}
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <ActionMenu onEdit={() => openEditModal(cat)} onDelete={() => setDeleteConfirm(cat)}/>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="pagination">
            <button className="page-btn" disabled={currentPage === 1} onClick={() => setCurrentPage(currentPage - 1)}>← Previous</button>
            <div className="page-numbers">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                .reduce<(number | string)[]>((acc, p, i, arr) => {
                  if (i > 0 && typeof arr[i-1] === "number" && (p as number)-(arr[i-1] as number) > 1) acc.push("...");
                  acc.push(p); return acc;
                }, [])
                .map((p, i) => typeof p === "string"
                  ? <span key={`d${i}`} className="page-dots">...</span>
                  : <button key={p} className={`page-num ${currentPage === p ? "active" : ""}`} onClick={() => setCurrentPage(p)}>{p}</button>
                )}
            </div>
            <button className="page-btn" disabled={currentPage === totalPages} onClick={() => setCurrentPage(currentPage + 1)}>Next →</button>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{modalMode === "create" ? "✨ Add Category" : "✏️ Edit Category"}</h3>
              <button className="modal-close" onClick={closeModal}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
              </button>
            </div>
            {formError && <div className="error-banner" style={{ margin: "0 1.5rem" }}><span>{formError}</span></div>}
            <form className="modal-form" onSubmit={handleFormSubmit}>
              <div className="input-group">
                <label>Category Name *</label>
                <div className="input-wrapper">
                  <input type="text" value={formName} onChange={e => setFormName(e.target.value)}
                    placeholder="e.g. Breakfast, Veg, Non-Veg" autoFocus disabled={formSubmitting} style={{ paddingLeft: "0.9rem" }}/>
                </div>
              </div>
              <div className="input-group">
                <label>Description <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(optional)</span></label>
                <div className="input-wrapper">
                  <textarea value={formDesc} onChange={e => setFormDesc(e.target.value)}
                    placeholder="Brief description..." disabled={formSubmitting} rows={3}/>
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={closeModal} disabled={formSubmitting}>Cancel</button>
                <button type="submit" className="submit-btn" disabled={formSubmitting}>
                  {formSubmitting ? <span className="btn-loading"><span className="spinner"/>Saving...</span> : modalMode === "create" ? "Create Category" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🗑️ Delete Category</h3>
              <button className="modal-close" onClick={() => setDeleteConfirm(null)}>
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: "flex", alignItems: "center", gap: "14px", padding: "1rem", background: "var(--red-muted)", borderRadius: "10px" }}>
                <CategoryIcon name={deleteConfirm.name}/>
                <p style={{ fontSize: "0.88rem", lineHeight: 1.5 }}>
                  Delete <strong>"{deleteConfirm.name}"</strong>?<br/>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>Cannot be undone.</span>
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
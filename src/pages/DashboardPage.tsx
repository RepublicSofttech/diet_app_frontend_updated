import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { authService, type Category, type CategoryIngredient, type MealTime } from "../services/auth";

// ─── Time Config ──────────────────────────────────────────────────────────────
const TIME_SLOTS: { key: MealTime; label: string; sub: string; range: string; accent: string; glow: string; icon: string; bg: string }[] = [
  { key: "morning",   label: "Morning Fuel",    sub: "Start strong", range: "6–11 AM",     accent: "#f97316", glow: "rgba(249,115,22,0.3)",   icon: "🌅", bg: "linear-gradient(135deg,rgba(249,115,22,0.12),rgba(249,115,22,0.04))" },
  { key: "afternoon", label: "Power Lunch",     sub: "Stay energized", range: "12–4 PM",   accent: "#10b981", glow: "rgba(16,185,129,0.3)",   icon: "💪", bg: "linear-gradient(135deg,rgba(16,185,129,0.12),rgba(16,185,129,0.04))" },
  { key: "evening",   label: "Pre-Workout",     sub: "Fuel your gains", range: "5–8 PM",   accent: "#6c5ce7", glow: "rgba(108,92,231,0.3)",   icon: "🔥", bg: "linear-gradient(135deg,rgba(108,92,231,0.12),rgba(108,92,231,0.04))" },
  { key: "night",     label: "Recovery Meal",   sub: "Rest & repair", range: "9 PM–12 AM", accent: "#06b6d4", glow: "rgba(6,182,212,0.3)",    icon: "🌙", bg: "linear-gradient(135deg,rgba(6,182,212,0.12),rgba(6,182,212,0.04))" },
];

const QUOTES = [
  "💪 Your only limit is you. Fuel your body right!",
  "🔥 Eat clean, train dirty. Every meal counts.",
  "🏆 Champions are built in the kitchen, not just the gym.",
  "⚡ Proper nutrition is 70% of your fitness results.",
  "🥗 What you eat in private, you wear in public.",
];

function IngredientTag({ ing, accent }: { ing: CategoryIngredient; accent: string }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: "4px",
      padding: "4px 10px", borderRadius: "999px",
      background: `${accent}12`,
      border: `1px solid ${accent}30`,
      fontSize: "0.73rem", color: "var(--text-secondary)", fontWeight: 500,
    }}>
      {ing.is_vegan && <span style={{ color: "#10b981", fontSize: "0.6rem" }}>●</span>}
      {ing.is_non_vegetarian && <span style={{ color: "#f97316", fontSize: "0.6rem" }}>●</span>}
      {ing.ingredient_name}
      <span style={{ color: accent, fontWeight: 700, fontSize: "0.68rem" }}>{ing.calories}kcal</span>
    </span>
  );
}

function MealCard({ cat, accent, selected, onToggle }: { cat: Category; accent: string; selected: boolean; onToggle: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const ings = cat.ingredients ?? [];
  const totalCal = ings.reduce((s, i) => s + parseFloat(i.calories || "0"), 0);

  return (
    <div style={{
      background: selected ? `linear-gradient(135deg,${accent}18,${accent}06)` : "var(--bg-card)",
      border: `1.5px solid ${selected ? accent + "55" : "var(--border)"}`,
      borderRadius: "14px", padding: "1rem",
      transition: "all 0.25s", cursor: "pointer", position: "relative", overflow: "hidden",
      boxShadow: selected ? `0 4px 20px ${accent}20` : "none",
    }}>
      {selected && (
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: "2px", background: `linear-gradient(90deg,${accent},${accent}00)` }}/>
      )}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "0.65rem" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <span style={{
            display: "inline-block", background: `${accent}22`, color: accent,
            border: `1px solid ${accent}44`, borderRadius: "999px",
            padding: "2px 12px", fontSize: "0.78rem", fontWeight: 700, letterSpacing: "0.03em",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "100%",
          }}>{cat.name}</span>
          {cat.description && (
            <p style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "5px", lineHeight: 1.4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {cat.description}
            </p>
          )}
        </div>
        <button onClick={e => { e.stopPropagation(); onToggle(); }} style={{
          background: selected ? accent : "transparent",
          border: `1.5px solid ${selected ? accent : "var(--border)"}`,
          borderRadius: "8px", width: "26px", height: "26px",
          display: "flex", alignItems: "center", justifyContent: "center",
          cursor: "pointer", transition: "all 0.2s", flexShrink: 0, marginLeft: "8px",
        }}>
          {selected
            ? <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-5" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
            : <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 2v8M2 6h8" stroke="var(--text-muted)" strokeWidth="1.6" strokeLinecap="round"/></svg>
          }
        </button>
      </div>

      <div style={{ display: "flex", gap: "10px", marginBottom: "0.6rem" }}>
        <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>🥗 {ings.length} items</span>
        {totalCal > 0 && <span style={{ fontSize: "0.72rem", color: accent, fontWeight: 700 }}>🔥 {Math.round(totalCal)} kcal</span>}
      </div>

      {ings.length > 0 && (
        <div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
            {(expanded ? ings : ings.slice(0, 3)).map(ing => <IngredientTag key={ing.id} ing={ing} accent={accent}/>)}
            {!expanded && ings.length > 3 && (
              <button onClick={e => { e.stopPropagation(); setExpanded(true); }}
                style={{ background: "none", border: "1px dashed var(--border)", borderRadius: "999px", padding: "4px 10px", fontSize: "0.72rem", color: "var(--text-muted)", cursor: "pointer" }}>
                +{ings.length - 3} more
              </button>
            )}
          </div>
          {expanded && (
            <button onClick={e => { e.stopPropagation(); setExpanded(false); }}
              style={{ marginTop: "6px", background: "none", border: "none", fontSize: "0.72rem", color: "var(--text-muted)", cursor: "pointer" }}>
              Show less ↑
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Macro Ring ───────────────────────────────────────────────────────────────
function MacroRing({ label, value, max, color, emoji }: { label: string; value: number; max: number; color: string; emoji: string }) {
  const pct = Math.min(value / max, 1);
  const r = 28; const circ = 2 * Math.PI * r;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
      <div style={{ position: "relative", width: "72px", height: "72px" }}>
        <svg width="72" height="72" viewBox="0 0 72 72" style={{ transform: "rotate(-90deg)" }}>
          <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6"/>
          <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="6"
            strokeDasharray={`${pct * circ} ${circ}`} strokeLinecap="round"
            style={{ transition: "stroke-dasharray 1s ease" }}/>
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.3rem" }}>
          {emoji}
        </div>
      </div>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: "1rem", fontWeight: 800, color }}>{Math.round(value)}</div>
        <div style={{ fontSize: "0.65rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</div>
      </div>
    </div>
  );
}

// ─── Main Dashboard ────────────────────────────────────────────────────────────
export function DashboardPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [activeDay, setActiveDay] = useState<"today" | "tomorrow" | "week">("today");
  const [quoteIdx] = useState(() => Math.floor(Math.random() * QUOTES.length));

  const name = user?.first_name || user?.email?.split("@")[0] || "Athlete";
  const initial = name.charAt(0).toUpperCase();
  const h = new Date().getHours();
  const greeting = h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 21 ? "Good evening" : "Good night";

  useEffect(() => {
    authService.fetchCategories({ page: 1, items_per_page: 100 })
      .then(d => setCategories(d.results || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  const grouped = categories.reduce<Record<string, Category[]>>((acc, cat) => {
    const k = cat.meal_time ?? "uncategorized";
    (acc[k] = acc[k] || []).push(cat); return acc;
  }, {});

  const selectedCats = categories.filter(c => selectedIds.has(c.id));
  const totalCalories = selectedCats.reduce((s, c) => s + (c.ingredients ?? []).reduce((si, i) => si + parseFloat(i.calories || "0"), 0), 0);
  const totalProtein = selectedCats.reduce((s, c) => s + (c.ingredients ?? []).reduce((si, i) => si + parseFloat((i as any).protein || "0"), 0), 0);
  const totalCarbs = selectedCats.reduce((s, c) => s + (c.ingredients ?? []).reduce((si, i) => si + parseFloat((i as any).carbs || "0"), 0), 0);
  const totalFat = selectedCats.reduce((s, c) => s + (c.ingredients ?? []).reduce((si, i) => si + parseFloat((i as any).fat || "0"), 0), 0);

  return (
    <div style={{ paddingBottom: "3rem" }}>

      {/* ── GYM HERO BANNER ─── */}
      <div style={{
        borderRadius: "20px", marginBottom: "1.5rem", padding: "2rem",
        position: "relative", overflow: "hidden",
        background: "linear-gradient(135deg, #0f0c1a 0%, #1a0f2e 40%, #0f1a2e 100%)",
        border: "1px solid rgba(108,92,231,0.3)",
      }}>
        {/* Animated orbs */}
        <div style={{ position:"absolute", top:"-80px", right:"-80px", width:"280px", height:"280px", background:"radial-gradient(circle,rgba(249,115,22,0.15) 0%,transparent 70%)", borderRadius:"50%", pointerEvents:"none" }}/>
        <div style={{ position:"absolute", bottom:"-60px", left:"20%", width:"200px", height:"200px", background:"radial-gradient(circle,rgba(108,92,231,0.12) 0%,transparent 70%)", borderRadius:"50%", pointerEvents:"none" }}/>
        <div style={{ position:"absolute", top:"20px", left:"40%", width:"120px", height:"120px", background:"radial-gradient(circle,rgba(16,185,129,0.08) 0%,transparent 70%)", borderRadius:"50%", pointerEvents:"none" }}/>

        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:"1rem", position:"relative", zIndex:1 }}>
          {/* User greeting */}
          <div style={{ display:"flex", alignItems:"center", gap:"1rem" }}>
            <div style={{
              width:"58px", height:"58px", borderRadius:"16px",
              background:"linear-gradient(135deg,#f97316,#6c5ce7)",
              display:"flex", alignItems:"center", justifyContent:"center",
              fontSize:"1.4rem", fontWeight:800, color:"#fff", flexShrink:0,
              boxShadow:"0 8px 24px rgba(249,115,22,0.3)",
            }}>{initial}</div>
            <div>
              <p style={{ fontSize:"0.78rem", color:"rgba(255,255,255,0.5)", margin:"0 0 2px" }}>{greeting} 👋</p>
              <h1 style={{ fontSize:"1.6rem", fontWeight:800, letterSpacing:"-0.03em", margin:0, color:"#fff" }}>
                {name}
              </h1>
              <p style={{ fontSize:"0.75rem", color:"rgba(255,255,255,0.4)", margin:"3px 0 0" }}>💪 Diet Tracker · Select your meals below</p>
            </div>
          </div>

          {/* Quick stats */}
          <div style={{ display:"flex", gap:"10px", flexWrap:"wrap" }}>
            {[
              { val: selectedIds.size, label: "Selected", color: "#6c5ce7" },
              { val: Math.round(totalCalories), label: "kcal", color: "#f97316" },
              { val: categories.length, label: "Meals", color: "#10b981" },
            ].map(s => (
              <div key={s.label} style={{
                background:"rgba(255,255,255,0.06)", border:`1px solid ${s.color}33`,
                borderRadius:"12px", padding:"0.65rem 1rem", textAlign:"center", minWidth:"72px",
              }}>
                <div style={{ fontSize:"1.3rem", fontWeight:800, color:s.color, lineHeight:1 }}>{s.val}</div>
                <div style={{ fontSize:"0.65rem", color:"rgba(255,255,255,0.4)", marginTop:"3px", textTransform:"uppercase", letterSpacing:"0.05em" }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Motivational quote */}
        <div style={{
          marginTop:"1.25rem", padding:"0.75rem 1rem",
          background:"rgba(249,115,22,0.08)", borderRadius:"10px",
          border:"1px solid rgba(249,115,22,0.2)",
          fontSize:"0.82rem", color:"rgba(255,179,71,0.9)",
          fontWeight:500, position:"relative", zIndex:1,
        }}>
          {QUOTES[quoteIdx]}
        </div>

        {/* Day selector */}
        <div style={{
          display:"flex", gap:"6px", marginTop:"1.25rem",
          background:"rgba(0,0,0,0.3)", border:"1px solid rgba(255,255,255,0.08)",
          borderRadius:"10px", padding:"4px", width:"fit-content",
          position:"relative", zIndex:1,
        }}>
          {(["today","tomorrow","week"] as const).map(d => (
            <button key={d} onClick={() => setActiveDay(d)} style={{
              padding:"5px 18px", borderRadius:"7px", border:"none",
              background: activeDay === d ? "linear-gradient(135deg,#f97316,#6c5ce7)" : "transparent",
              color: activeDay === d ? "#fff" : "rgba(255,255,255,0.4)",
              fontSize:"0.78rem", fontWeight: activeDay === d ? 700 : 400,
              cursor:"pointer", transition:"all 0.2s", textTransform:"capitalize",
              boxShadow: activeDay === d ? "0 4px 12px rgba(249,115,22,0.3)" : "none",
            }}>{d}</button>
          ))}
        </div>
      </div>

      {/* ── MACRO TRACKER ─── */}
      {selectedIds.size > 0 && (
        <div style={{
          borderRadius:"20px", padding:"1.5rem", marginBottom:"1.5rem",
          background:"linear-gradient(135deg,rgba(16,185,129,0.08),rgba(6,182,212,0.05))",
          border:"1px solid rgba(16,185,129,0.2)",
        }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"1.25rem", flexWrap:"wrap", gap:"1rem" }}>
            <div>
              <h3 style={{ margin:0, fontSize:"1rem", fontWeight:700 }}>📊 Today's Macro Tracker</h3>
              <p style={{ margin:"3px 0 0", fontSize:"0.75rem", color:"var(--text-muted)" }}>
                Based on {selectedCats.length} selected meal{selectedCats.length !== 1 ? "s" : ""}
              </p>
            </div>
            <button onClick={() => setSelectedIds(new Set())} style={{
              background:"rgba(255,107,107,0.1)", border:"1px solid rgba(255,107,107,0.25)",
              borderRadius:"8px", color:"#ff6b6b", padding:"6px 14px",
              fontSize:"0.78rem", fontWeight:600, cursor:"pointer",
            }}>Clear Plan</button>
          </div>

          <div style={{ display:"flex", justifyContent:"space-around", flexWrap:"wrap", gap:"1rem" }}>
            <MacroRing label="Protein (g)" value={totalProtein} max={150} color="#10b981" emoji="💪"/>
            <MacroRing label="Carbs (g)"   value={totalCarbs}   max={250} color="#f97316" emoji="⚡"/>
            <MacroRing label="Fat (g)"     value={totalFat}     max={65}  color="#a78bfa" emoji="🥑"/>
            <MacroRing label="Calories"    value={totalCalories} max={2000} color="#06b6d4" emoji="🔥"/>
          </div>

          {/* Calorie bar */}
          <div style={{ marginTop:"1.25rem" }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:"6px" }}>
              <span style={{ fontSize:"0.75rem", color:"var(--text-secondary)" }}>Daily Calorie Goal</span>
              <span style={{ fontSize:"0.75rem", fontWeight:700, color: totalCalories > 2000 ? "#ff6b6b" : "#10b981" }}>
                {Math.round(totalCalories)} / 2000 kcal
              </span>
            </div>
            <div style={{ background:"rgba(255,255,255,0.06)", borderRadius:"999px", height:"8px", overflow:"hidden" }}>
              <div style={{
                height:"100%", borderRadius:"999px", transition:"width 1s ease",
                width:`${Math.min(totalCalories / 2000 * 100, 100)}%`,
                background: totalCalories > 2000
                  ? "linear-gradient(90deg,#f97316,#ff6b6b)"
                  : "linear-gradient(90deg,#10b981,#06b6d4)",
              }}/>
            </div>
          </div>

          {/* Selected meals chips */}
          <div style={{ marginTop:"1rem", display:"flex", flexWrap:"wrap", gap:"6px" }}>
            {selectedCats.map(cat => (
              <span key={cat.id} style={{
                background:"rgba(16,185,129,0.12)", border:"1px solid rgba(16,185,129,0.25)",
                borderRadius:"999px", padding:"3px 10px",
                fontSize:"0.73rem", color:"#10b981", fontWeight:600,
              }}>{cat.name}</span>
            ))}
          </div>
        </div>
      )}

      {/* ── GYM STAT CARDS ─── */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", gap:"10px", marginBottom:"1.5rem" }}>
        {[
          { icon:"🏋️", label:"Workout Days", val:"5 / 7", color:"#f97316", bg:"rgba(249,115,22,0.1)", border:"rgba(249,115,22,0.2)" },
          { icon:"💧", label:"Water Intake", val:"2.4 L", color:"#06b6d4", bg:"rgba(6,182,212,0.1)",   border:"rgba(6,182,212,0.2)" },
          { icon:"😴", label:"Sleep",        val:"7.5 hrs",color:"#6c5ce7", bg:"rgba(108,92,231,0.1)", border:"rgba(108,92,231,0.2)" },
          { icon:"⚖️", label:"BMI",         val:"22.4",  color:"#10b981", bg:"rgba(16,185,129,0.1)",  border:"rgba(16,185,129,0.2)" },
        ].map(s => (
          <div key={s.label} style={{
            background:s.bg, border:`1px solid ${s.border}`,
            borderRadius:"14px", padding:"1rem",
            display:"flex", flexDirection:"column", gap:"6px",
            transition:"transform 0.2s",
          }}
            onMouseEnter={e => (e.currentTarget.style.transform = "translateY(-2px)")}
            onMouseLeave={e => (e.currentTarget.style.transform = "translateY(0)")}
          >
            <span style={{ fontSize:"1.6rem" }}>{s.icon}</span>
            <div style={{ fontSize:"1.1rem", fontWeight:800, color:s.color }}>{s.val}</div>
            <div style={{ fontSize:"0.72rem", color:"var(--text-muted)", textTransform:"uppercase", letterSpacing:"0.04em" }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── MEAL SECTIONS ─── */}
      {loading ? (
        <div style={{ padding:"3rem", textAlign:"center" }}>
          <div style={{ width:"40px", height:"40px", border:"3px solid rgba(249,115,22,0.2)", borderTopColor:"#f97316", borderRadius:"50%", animation:"spin 0.7s linear infinite", margin:"0 auto 1rem" }}/>
          <p style={{ color:"var(--text-muted)" }}>Loading your meal plan…</p>
        </div>
      ) : categories.length === 0 ? (
        <div style={{ textAlign:"center", padding:"4rem 2rem", background:"var(--bg-secondary)", border:"1px dashed var(--border)", borderRadius:"20px" }}>
          <div style={{ fontSize:"3.5rem", marginBottom:"1rem" }}>🍽️</div>
          <h3 style={{ fontWeight:700, marginBottom:"0.5rem" }}>No meals configured yet</h3>
          <p style={{ color:"var(--text-muted)", fontSize:"0.9rem" }}>Go to <strong>Categories</strong> to add meals with time slots and ingredients.</p>
        </div>
      ) : (
        <>
          {TIME_SLOTS.map(slot => {
            const cats = grouped[slot.key] ?? [];
            if (cats.length === 0) return null;
            return (
              <div key={slot.key} style={{
                background:slot.bg, border:`1px solid ${slot.accent}22`,
                borderRadius:"20px", padding:"1.5rem", marginBottom:"1.25rem",
                position:"relative", overflow:"hidden",
              }}>
                {/* Glow orb */}
                <div style={{ position:"absolute", top:"-50px", right:"-50px", width:"160px", height:"160px", background:slot.glow, borderRadius:"50%", filter:"blur(60px)", pointerEvents:"none" }}/>

                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:"1rem" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:"12px" }}>
                    <div style={{
                      width:"46px", height:"46px", borderRadius:"14px",
                      background:`${slot.accent}22`, border:`1.5px solid ${slot.accent}44`,
                      display:"flex", alignItems:"center", justifyContent:"center", fontSize:"1.5rem",
                    }}>{slot.icon}</div>
                    <div>
                      <h3 style={{ margin:0, fontWeight:800, color:slot.accent, fontSize:"1rem", letterSpacing:"-0.01em" }}>{slot.label}</h3>
                      <p style={{ margin:"2px 0 0", fontSize:"0.72rem", color:"var(--text-muted)" }}>{slot.sub} · {slot.range}</p>
                    </div>
                  </div>
                  <div style={{ background:`${slot.accent}18`, border:`1px solid ${slot.accent}33`, borderRadius:"999px", padding:"3px 12px", fontSize:"0.72rem", color:slot.accent, fontWeight:700 }}>
                    {cats.length} {cats.length === 1 ? "option" : "options"}
                  </div>
                </div>

                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))", gap:"0.75rem" }}>
                  {cats.map(cat => (
                    <MealCard key={cat.id} cat={cat} accent={slot.accent}
                      selected={selectedIds.has(cat.id)} onToggle={() => toggleSelect(cat.id)}/>
                  ))}
                </div>
              </div>
            );
          })}

          {(grouped["uncategorized"] ?? []).length > 0 && (
            <div style={{ background:"var(--bg-secondary)", border:"1px solid var(--border)", borderRadius:"20px", padding:"1.5rem" }}>
              <h3 style={{ fontSize:"0.9rem", color:"var(--text-muted)", marginBottom:"1rem", fontWeight:600 }}>📋 Other Meals</h3>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))", gap:"0.75rem" }}>
                {grouped["uncategorized"].map(cat => (
                  <MealCard key={cat.id} cat={cat} accent="var(--accent)"
                    selected={selectedIds.has(cat.id)} onToggle={() => toggleSelect(cat.id)}/>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/v1/api";
const TOKEN_KEY = "auth_token";
const TOKEN_EXPIRY_KEY = "auth_token_expiry";
const USER_DATA_KEY = "auth_user_data";
const TOKEN_LIFETIME_DAYS = 30;

// ── Interfaces ─────────────────────────────────────────────────────────────────

export interface LoginCredentials { email: string; password: string; }

export interface UserData {
  id: number; first_name: string; last_name: string; email: string;
  age: number | null; gender: string; height_cm: number | null; weight_kg: number | null;
  activity_level: string | null; dietary_preferences: string | null; allergies: string | null;
  is_active: boolean; is_staff: boolean; profile_picture: string | null; role: string | null;
}

export interface LoginResponse {
  status: string; message: string;
  data: { token: string } & UserData;
}

export type MealTime = "morning" | "afternoon" | "evening" | "night";
export type DietType = "vegan" | "vegetarian" | "non-vegetarian";

export interface CategoryIngredient {
  id: number;
  ingredient: number;
  ingredient_name: string;
  calories: string;
  is_vegan: boolean;
  is_non_vegetarian: boolean;
}

export interface Category {
  id: number;
  name: string;
  description: string;
  meal_time: MealTime | null;
  ingredients: CategoryIngredient[];
}

export interface Ingredient {
  id: number;
  name: string;
  calories: string;
  protein?: string;
  carbs?: string;
  fat?: string;
  is_vegan: boolean;
  is_non_vegetarian: boolean;
}

// ── Meal (Recipe) ──────────────────────────────────────────────────────────────
export interface Meal {
  id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  diet_type: DietType;
  category: number | null;
  category_name?: string;
  is_approved: boolean;
  created_by: number | null;
  approved_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface MealPayload {
  name: string;
  description?: string;
  diet_type: DietType;
  category?: number | null;
}

export interface PaginatedResponse<T> {
  count: number; next: string | null; previous: string | null; results: T[];
}

export interface CategoryPayload {
  name: string;
  description: string;
  meal_time?: MealTime | null;
}

// ── Auth Service ───────────────────────────────────────────────────────────────

export const authService = {

  // ── Auth ──────────────────────────────────────────────────────────────────
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const res = await fetch(`${API_BASE}/login`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || err.message || "Invalid credentials");
    }
    const data: LoginResponse = await res.json();
    if (data.status !== "Success") throw new Error(data.message || "Login failed");
    return data;
  },

  async logoutFromServer(): Promise<void> {
    const token = this.getToken();
    if (!token) return;
    try {
      await fetch(`${API_BASE}/logout`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `token ${token}` },
      });
    } catch { /* clear locally even if server fails */ }
  },

  // ── Token ─────────────────────────────────────────────────────────────────
  saveToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(TOKEN_EXPIRY_KEY, (Date.now() + TOKEN_LIFETIME_DAYS * 86400000).toString());
  },

  getToken(): string | null {
    const token = localStorage.getItem(TOKEN_KEY);
    const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY);
    if (!token || !expiry) return null;
    if (Date.now() > parseInt(expiry, 10)) { this.clearAll(); return null; }
    return token;
  },

  saveUserData(user: UserData): void {
    localStorage.setItem(USER_DATA_KEY, JSON.stringify(user));
  },

  getUserData(): UserData | null {
    const raw = localStorage.getItem(USER_DATA_KEY);
    if (!raw) return null;
    try { return JSON.parse(raw); } catch { return null; }
  },

  clearAll(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_EXPIRY_KEY);
    localStorage.removeItem(USER_DATA_KEY);
  },

  isAuthenticated(): boolean { return this.getToken() !== null; },

  getAuthHeaders(): Record<string, string> {
    const token = this.getToken();
    return {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `token ${token}` } : {}),
    };
  },

  // ── Categories CRUD ────────────────────────────────────────────────────────
  async fetchCategories(params?: {
    page?: number; items_per_page?: number; name?: string; id?: string;
  }): Promise<PaginatedResponse<Category>> {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", params.page.toString());
    if (params?.items_per_page) query.set("items_per_page", params.items_per_page.toString());
    if (params?.name) query.set("name", params.name);
    if (params?.id) query.set("id", params.id);
    const qs = query.toString();
    const res = await fetch(`${API_BASE}/categories/${qs ? `?${qs}` : ""}`, {
      method: "GET", headers: this.getAuthHeaders(),
    });
    if (res.status === 401) { this.clearAll(); throw new Error("Session expired. Please login again."); }
    if (!res.ok) throw new Error("Failed to fetch categories");
    return res.json();
  },

  async createCategory(payload: CategoryPayload): Promise<Category> {
    const res = await fetch(`${API_BASE}/categories/`, {
      method: "POST", headers: this.getAuthHeaders(), body: JSON.stringify(payload),
    });
    if (res.status === 401) { this.clearAll(); throw new Error("Session expired."); }
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.detail || e.name?.[0] || "Failed to create category");
    }
    return res.json();
  },

  async updateCategory(id: number, payload: CategoryPayload): Promise<Category> {
    const res = await fetch(`${API_BASE}/categories/${id}/`, {
      method: "PUT", headers: this.getAuthHeaders(), body: JSON.stringify(payload),
    });
    if (res.status === 401) { this.clearAll(); throw new Error("Session expired."); }
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.detail || e.name?.[0] || "Failed to update category");
    }
    return res.json();
  },

  async deleteCategory(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/categories/${id}/`, {
      method: "DELETE", headers: this.getAuthHeaders(),
    });
    if (res.status === 401) { this.clearAll(); throw new Error("Session expired."); }
    if (!res.ok) throw new Error("Failed to delete category");
  },

  // ── Category Ingredients ───────────────────────────────────────────────────
  async addIngredientToCategory(categoryId: number, ingredientId: number): Promise<CategoryIngredient> {
    const res = await fetch(`${API_BASE}/categories/${categoryId}/add-ingredient/`, {
      method: "POST",
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ ingredient: ingredientId }),
    });
    if (res.status === 401) { this.clearAll(); throw new Error("Session expired."); }
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.detail || "Failed to add ingredient");
    }
    return res.json();
  },

  async removeIngredientFromCategory(categoryId: number, ingredientId: number): Promise<void> {
    const res = await fetch(`${API_BASE}/categories/${categoryId}/remove-ingredient/${ingredientId}/`, {
      method: "DELETE", headers: this.getAuthHeaders(),
    });
    if (res.status === 401) { this.clearAll(); throw new Error("Session expired."); }
    if (!res.ok) throw new Error("Failed to remove ingredient");
  },

  // ── Ingredients CRUD ───────────────────────────────────────────────────────
  async fetchIngredients(params?: {
    name?: string; page?: number; items_per_page?: number;
  }): Promise<PaginatedResponse<Ingredient>> {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", params.page.toString());
    if (params?.items_per_page) query.set("items_per_page", params.items_per_page.toString());
    if (params?.name) query.set("name", params.name);
    const qs = query.toString();
    const res = await fetch(`${API_BASE}/ingredients/${qs ? `?${qs}` : ""}`, {
      method: "GET", headers: this.getAuthHeaders(),
    });
    if (res.status === 401) { this.clearAll(); throw new Error("Session expired. Please login again."); }
    if (!res.ok) throw new Error("Failed to fetch ingredients");
    return res.json();
  },

  async createIngredient(payload: Omit<Ingredient, "id">): Promise<Ingredient> {
    const res = await fetch(`${API_BASE}/ingredients/`, {
      method: "POST", headers: this.getAuthHeaders(), body: JSON.stringify(payload),
    });
    if (res.status === 401) { this.clearAll(); throw new Error("Session expired."); }
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.detail || e.name?.[0] || "Failed to create ingredient");
    }
    return res.json();
  },

  async updateIngredient(id: number, payload: Omit<Ingredient, "id">): Promise<Ingredient> {
    const res = await fetch(`${API_BASE}/ingredients/${id}/`, {
      method: "PUT", headers: this.getAuthHeaders(), body: JSON.stringify(payload),
    });
    if (res.status === 401) { this.clearAll(); throw new Error("Session expired."); }
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.detail || e.name?.[0] || "Failed to update ingredient");
    }
    return res.json();
  },

  async deleteIngredient(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/ingredients/${id}/`, {
      method: "DELETE", headers: this.getAuthHeaders(),
    });
    if (res.status === 401) { this.clearAll(); throw new Error("Session expired."); }
    if (!res.ok) throw new Error("Failed to delete ingredient");
  },

  // ── Meals (Recipe) CRUD ────────────────────────────────────────────────────
  async fetchMeals(params?: {
    page?: number; items_per_page?: number; name?: string; diet_type?: string; category?: number;
  }): Promise<PaginatedResponse<Meal>> {
    const query = new URLSearchParams();
    if (params?.page)           query.set("page", params.page.toString());
    if (params?.items_per_page) query.set("items_per_page", params.items_per_page.toString());
    if (params?.name)           query.set("name", params.name);
    if (params?.diet_type)      query.set("diet_type", params.diet_type);
    if (params?.category)       query.set("category", params.category.toString());
    const qs = query.toString();
    const res = await fetch(`${API_BASE}/recipe/${qs ? `?${qs}` : ""}`, {
      method: "GET", headers: this.getAuthHeaders(),
    });
    if (res.status === 401) { this.clearAll(); throw new Error("Session expired. Please login again."); }
    if (!res.ok) throw new Error("Failed to fetch meals");
    return res.json();
  },

  async createMeal(payload: MealPayload): Promise<Meal> {
    const res = await fetch(`${API_BASE}/recipe/`, {
      method: "POST", headers: this.getAuthHeaders(), body: JSON.stringify(payload),
    });
    if (res.status === 401) { this.clearAll(); throw new Error("Session expired."); }
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.detail || e.name?.[0] || "Failed to create meal");
    }
    return res.json();
  },

  async updateMeal(id: number, payload: MealPayload): Promise<Meal> {
    const res = await fetch(`${API_BASE}/recipe/${id}/`, {
      method: "PUT", headers: this.getAuthHeaders(), body: JSON.stringify(payload),
    });
    if (res.status === 401) { this.clearAll(); throw new Error("Session expired."); }
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      throw new Error(e.detail || e.name?.[0] || "Failed to update meal");
    }
    return res.json();
  },

  async deleteMeal(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/recipe/${id}/`, {
      method: "DELETE", headers: this.getAuthHeaders(),
    });
    if (res.status === 401) { this.clearAll(); throw new Error("Session expired."); }
    if (!res.ok) throw new Error("Failed to delete meal");
  },
};
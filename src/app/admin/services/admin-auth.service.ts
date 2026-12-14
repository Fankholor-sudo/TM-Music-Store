import { Injectable, inject, signal, computed } from '@angular/core';
import { SupabaseService } from '@/app/services/supabase.service';
import { environment } from '@/environments/environment';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
}

interface LoginResponse {
  success?: boolean;
  error?: string;
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
  user?: { id: string; email: string; name: string };
}

@Injectable({ providedIn: 'root' })
export class AdminAuthService {
  private supabase = inject(SupabaseService).supabase;

  readonly user = signal<AdminUser | null>(null);
  readonly loading = signal(true);
  readonly isAuthenticated = computed(() => this.user() !== null);

  constructor() {
    this.restoreSession();
    this.supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        this.user.set(null);
      }
    });
  }

  private async restoreSession(): Promise<void> {
    try {
      const { data, error } = await this.supabase.auth.getSession();
      if (error || !data.session) {
        this.user.set(null);
        return;
      }
      if (this.isAdminJwt(data.session.access_token)) {
        this.user.set({
          id: data.session.user.id,
          email: data.session.user.email ?? '',
          name:
            (data.session.user.user_metadata?.['full_name'] as string | undefined) ??
            data.session.user.email ??
            '',
        });
      } else {
        await this.supabase.auth.signOut();
        this.user.set(null);
      }
    } finally {
      this.loading.set(false);
    }
  }

  private isAdminJwt(jwt: string): boolean {
    try {
      const payload = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return payload?.app_metadata?.role === 'admin';
    } catch {
      return false;
    }
  }

  async login(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
    let response: LoginResponse;
    try {
      const res = await fetch(`${environment.supabaseUrl}/functions/v1/admin-login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${environment.supabaseAnonKey}`,
        },
        body: JSON.stringify({ email, password }),
      });
      response = (await res.json()) as LoginResponse;
      if (!res.ok) {
        return { ok: false, error: response.error ?? 'Could not sign in' };
      }
    } catch {
      return { ok: false, error: 'Could not reach the sign-in service' };
    }

    if (!response.access_token || !response.refresh_token || !response.user) {
      return { ok: false, error: 'Unexpected sign-in response' };
    }

    const { error: sessionError } = await this.supabase.auth.setSession({
      access_token: response.access_token,
      refresh_token: response.refresh_token,
    });
    if (sessionError) {
      return { ok: false, error: 'Could not establish the session' };
    }

    this.user.set(response.user);
    return { ok: true };
  }

  async logout(): Promise<void> {
    await this.supabase.auth.signOut();
    this.user.set(null);
  }
}

import { Injectable } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../enviroments/enviroments';

@Injectable({
  providedIn: 'root'
})
export class DatabaseService {

  private readonly supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(
      environment.supabaseUrl,
      environment.supabaseKey
    );
  }

  // =========================
  // USERS
  // =========================

  public async getUsers() {
    return await this.supabase
      .from('users')
      .select('*');
  }

  public async getUser(id: string) {
    return await this.supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();
  }

  public async createUser(user: { username: string }) {
    return await this.supabase
      .from('users')
      .insert(user)
      .select()
      .single();
  }

  public async deleteUser(id: string) {
    return await this.supabase
      .from('users')
      .delete()
      .eq('id', id);
  }

  // =========================
  // GOALS
  // =========================

  public async getGoals() {
    return await this.supabase
      .from('goals')
      .select('*, user:users(id, username)');
  }

  public async getGoal(id: string) {
    return await this.supabase
      .from('goals')
      .select('*')
      .eq('id', id)
      .single();
  }

  public async getUserGoals(userId: string) {
    return await this.supabase
      .from('goals')
      .select('*')
      .eq('user_id', userId);
  }

  public async createGoal(goal: {
    goal: string;
    user_id: string;
    completed?: boolean;
    position?: number;
  }) {
    return await this.supabase
      .from('goals')
      .insert(goal)
      .select()
      .single();
  }

  public async updateGoal(
    id: string,
    updates: {
      goal?: string;
      completed?: boolean;
      position?: number;
    }
  ) {
    return await this.supabase
      .from('goals')
      .update(updates)
      .eq('id', id)
      .select()
      .maybeSingle();
  }

  public async deleteGoal(id: string) {
    return await this.supabase
      .from('goals')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();
  }
}
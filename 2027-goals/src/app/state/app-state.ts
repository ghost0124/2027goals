export class AppState {
  static selectedUserId: string | null = null;

  static setUser(userId: string): void {
    this.selectedUserId = userId;
  }

  static clearUser(): void {
    this.selectedUserId = null;
  }

  static hasUser(): boolean {
    return this.selectedUserId !== null;
  }
}
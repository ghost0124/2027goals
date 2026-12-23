import { Component, inject, signal } from '@angular/core';
import {
  ConfigurableUser,
  InputConfigurationComponent,
  InputConfiguration
} from './components/input-configuration/input-configuration';
import { DuplicateCheckInput } from './components/duplicate-check-input/duplicate-check-input';
import { DatabaseService } from '../DB/database.service';
import { Goal } from './model/goal';

@Component({
  selector: 'app-root',
  imports: [InputConfigurationComponent, DuplicateCheckInput],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('2027-goals');

  currentConfiguration = signal<InputConfiguration | null>(null);
  addedUser = signal<ConfigurableUser | null>(null);

  onConfigurationChange(config: InputConfiguration): void {
    this.currentConfiguration.set(config);

    console.log('Selected user:', config.selectedUser);
    console.log('Recipient:', config.recipientId);
    console.log('Source users:', config.sourceUserIds);
  }

   getValue(value: string): void {
    console.log('Received value:', value);
  }

  private db = inject(DatabaseService);
  users: any[] = [];
  goals = signal<Goal[]>([]);
  userError = signal('');
  userSuccess = signal('');
  userPending = signal('');
  goalError = signal('');
  goalSuccess = signal('');
  goalPending = signal('');

  async ngOnInit() {
    const [{ data: users }, { data: goals, error: goalsError }] =
      await Promise.all([this.db.getUsers(), this.db.getGoals()]);

    this.users = users ?? [];
    if (goalsError) {
      this.goalError.set('Could not load goals.');
    } else {
      this.goals.set((goals ?? []) as Goal[]);
    }
  }

  async addUser(value: string): Promise<void> {
    this.userError.set('');
    this.userSuccess.set('');
    this.userPending.set('Checking for an existing user...');

    try {
      const normalizedValue = value.trim().toLowerCase();
      const { data, error } = await this.db.getUsers();

      if (error) {
        throw error;
      }

      const exists = (data ?? []).some(
        user => {
          const username = user.username ?? user.User;
          return typeof username === 'string' &&
            username.trim().toLowerCase() === normalizedValue;
        }
      );

      if (exists) {
        this.userError.set(`User "${value.trim()}" already exists.`);
        return;
      }

      this.userPending.set('Inserting user into Supabase...');
      const { data: createdUser, error: createError } = await this.db.createUser({
        username: value.trim(),
      });

      if (createError) {
        throw createError;
      }

      if (!createdUser) {
        throw new Error('The database did not return the created user.');
      }

      this.users.push(createdUser);
      this.addedUser.set({
        id: String(createdUser.id),
        username: String(createdUser.username ?? createdUser.User ?? value.trim()),
      });
      this.userSuccess.set(
        `Added user "${createdUser.username ?? createdUser.User ?? value.trim()}".`
      );
    } catch (error) {
      console.error('Unable to create user:', error);
      this.userError.set(this.describeError(error));
    } finally {
      this.userPending.set('');
    }
  }

  private describeError(error: unknown): string {
    if (error && typeof error === 'object' && 'message' in error) {
      return String(error.message);
    }

    return 'Could not save the user. Please try again.';
  }

  async addGoal(value: string): Promise<void> {
    this.goalError.set('');
    this.goalSuccess.set('');

    const userId = this.currentConfiguration()?.recipientId;
    if (!userId) {
      this.goalError.set('Select a user before adding a goal.');
      return;
    }

    this.goalPending.set('Saving goal...');

    try {
      const currentUserGoals = this.goals().filter(
        goal => String(goal.user_id) === userId
      );
      const position = currentUserGoals.reduce(
        (max, goal) => Math.max(max, goal.position ?? -1),
        -1
      ) + 1;

      const { data, error } = await this.db.createGoal({
        goal: value.trim(),
        user_id: userId,
        position,
      });

      if (error) {
        throw error;
      }

      if (!data) {
        throw new Error('The database did not return the created goal.');
      }

      this.goals.update(goals => [...goals, data as Goal]);
      this.goalSuccess.set(`Added goal "${value.trim()}".`);
    } catch (error) {
      console.error('Unable to create goal:', error);
      this.goalError.set(this.describeError(error));
    } finally {
      this.goalPending.set('');
    }
  }

  removeGoal(goalId: string): void {
    this.goals.update(goals => goals.filter(goal => String(goal.id) !== goalId));
  }

  updateGoal(updatedGoal: Goal): void {
    this.goals.update(goals => goals.map(goal =>
      String(goal.id) === String(updatedGoal.id)
        ? { ...goal, ...updatedGoal }
        : goal
    ));
  }
}


import { Component, EventEmitter, inject, Input, OnChanges, OnInit, Output, SimpleChanges, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DatabaseService } from '../../../DB/database.service';
import { GoalList } from '../goal-list/goal-list';
import { Goal } from '../../model/goal';

export interface ConfigurableUser {
  id: string;
  username: string;
}

export interface InputConfiguration {
  selectedUser: string | null;
  recipientId: string;
  sourceUserIds: string[];
}

@Component({
  selector: 'app-input-configuration',
  standalone: true,
  imports: [CommonModule, GoalList],
  templateUrl: 'input-configuration.html',
  styleUrls: ['input-configuration.css']
})

export class InputConfigurationComponent implements OnInit, OnChanges {

  private db = inject(DatabaseService);

  @Input() goals: Goal[] = [];
  @Input() addedUser: ConfigurableUser | null = null;

  @Output() configurationChange =
    new EventEmitter<InputConfiguration>();
  @Output() goalDeleted = new EventEmitter<string>();
  @Output() goalUpdated = new EventEmitter<Goal>();

  users = signal<ConfigurableUser[]>([]);
  selectedUser = signal<ConfigurableUser | null>(null);
  sourceUserIds = signal<string[]>([]);
  loading = signal(false);
  loadError = signal('');

  ngOnChanges(changes: SimpleChanges): void {
    const addedUser = changes['addedUser']?.currentValue as ConfigurableUser | null;
    if (!addedUser || !addedUser.id || !addedUser.username) {
      return;
    }

    this.users.update(users => users.some(user => user.id === addedUser.id)
      ? users
      : [...users, addedUser]);
  }

  get selectedGoals(): Goal[] {
    const selectedUser = this.selectedUser();
    if (!selectedUser) {
      return [];
    }

    return this.goals.filter(
      goal => String(goal.user_id) === selectedUser.id
    );
  }

  async ngOnInit(): Promise<void> {
    this.loading.set(true);

    try {
      const { data, error } = await this.db.getUsers();

      if (error) {
        this.loadError.set('Could not load users.');
        return;
      }

      this.users.set((data ?? []).flatMap(user => {
        const username = typeof user.username === 'string'
          ? user.username.trim()
          : '';

        if (!username || user.id === null || user.id === undefined) {
          return [];
        }

        return [{ id: String(user.id), username }];
      }));

      if (this.users().length > 0) {
        this.switchUser(this.users()[0]);
      }
    } catch {
      this.loadError.set('Could not load users.');
    } finally {
      this.loading.set(false);
    }
  }

  switchUser(user: ConfigurableUser): void {
    this.selectedUser.set(user);
    this.sourceUserIds.set([user.id]);

    this.emitConfiguration();
  }

  toggleSourceUser(userId: string): void {
    this.sourceUserIds.update(sourceUserIds => sourceUserIds.includes(userId)
      ? sourceUserIds.filter(id => id !== userId)
      : [...sourceUserIds, userId]);

    this.emitConfiguration();
  }

  forwardGoalDeleted(goalId: string): void {
    this.goalDeleted.emit(goalId);
  }

  forwardGoalUpdated(goal: Goal): void {
    this.goalUpdated.emit(goal);
  }

  emitConfiguration(): void {
    this.configurationChange.emit({
      selectedUser: this.selectedUser()?.username ?? null,
      recipientId: this.selectedUser()?.id ?? '',
      sourceUserIds: [...this.sourceUserIds()]
    });
  }
}

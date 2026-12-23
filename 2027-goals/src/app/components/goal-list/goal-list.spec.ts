import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DatabaseService } from '../../../DB/database.service';
import { Goal } from '../../model/goal';
import { GoalList } from './goal-list';

describe('GoalList', () => {
  let component: GoalList;
  let fixture: ComponentFixture<GoalList>;
  let deleteGoal: ReturnType<typeof vi.fn>;
  let updateGoal: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    deleteGoal = vi.fn().mockResolvedValue({
      data: { id: 'goal-1' },
      error: null,
    });
    updateGoal = vi.fn().mockResolvedValue({
      data: { id: 'goal-1', completed: true },
      error: null,
    });

    await TestBed.configureTestingModule({
      imports: [GoalList],
      providers: [{
        provide: DatabaseService,
        useValue: { deleteGoal, updateGoal },
      }],
    }).compileComponents();

    fixture = TestBed.createComponent(GoalList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('deletes the goal and emits its ID after confirmation', async () => {
    const goal: Goal = {
      id: 'goal-1',
      goal: 'Read more',
      user_id: 'user-1',
      completed: false,
      position: 0,
    };
    const deleted = vi.fn();
    component.goalDeleted.subscribe(deleted);
    component.pendingDelete.set(goal);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('dialog').close = vi.fn();

    await component.confirmDelete();

    expect(deleteGoal).toHaveBeenCalledWith('goal-1');
    expect(deleted).toHaveBeenCalledWith('goal-1');
  });

  it('does not emit when Supabase does not delete a row', async () => {
    deleteGoal.mockResolvedValue({ data: null, error: null });
    const deleted = vi.fn();
    component.goalDeleted.subscribe(deleted);
    component.pendingDelete.set({
      id: 'goal-1',
      goal: 'Read more',
      user_id: 'user-1',
      completed: false,
      position: 0,
    });

    await component.confirmDelete();

    expect(deleted).not.toHaveBeenCalled();
    expect(component.deleteError()).toContain('Check the database delete policy');
  });

  it('persists completion before emitting the updated goal', async () => {
    const goal: Goal = {
      id: 'goal-1',
      goal: 'Read more',
      user_id: 'user-1',
      completed: false,
      position: 0,
    };
    const updated = vi.fn();
    component.goalUpdated.subscribe(updated);

    await component.toggleGoal(goal);

    expect(updateGoal).toHaveBeenCalledWith('goal-1', { completed: true });
    expect(updated).toHaveBeenCalledWith({ ...goal, completed: true });
  });

  it('does not emit an updated goal when the database update fails', async () => {
    updateGoal.mockResolvedValue({ data: null, error: new Error('RLS denied') });
    const goal: Goal = {
      id: 'goal-1',
      goal: 'Read more',
      user_id: 'user-1',
      completed: false,
      position: 0,
    };
    const updated = vi.fn();
    component.goalUpdated.subscribe(updated);

    await component.toggleGoal(goal);

    expect(updated).not.toHaveBeenCalled();
    expect(component.updateError()).toBe('RLS denied');
  });

  it('reports when RLS filters the goal out of an update', async () => {
    updateGoal.mockResolvedValue({ data: null, error: null });
    const goal: Goal = {
      id: 'goal-1',
      goal: 'Read more',
      user_id: 'user-1',
      completed: false,
      position: 0,
    };

    await component.toggleGoal(goal);

    expect(component.updateError()).toContain('table UPDATE policy');
  });
});

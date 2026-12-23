import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DuplicateCheckInput } from './duplicate-check-input';
import { DatabaseService } from '../../../DB/database.service';

describe('DuplicateCheckInput', () => {
  let component: DuplicateCheckInput;
  let fixture: ComponentFixture<DuplicateCheckInput>;
  let getUsers: ReturnType<typeof vi.fn>;
  let getUserGoals: ReturnType<typeof vi.fn>;
  let createUser: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    getUsers = vi.fn().mockResolvedValue({ data: [], error: null });
    getUserGoals = vi.fn().mockResolvedValue({ data: [], error: null });
    createUser = vi.fn().mockResolvedValue({ data: null, error: null });

    await TestBed.configureTestingModule({
      imports: [DuplicateCheckInput],
      providers: [{
        provide: DatabaseService,
        useValue: {
          getUsers,
          getGoals: vi.fn().mockResolvedValue({ data: [], error: null }),
          getUserGoals,
          createUser,
        },
      }],
    }).compileComponents();

    fixture = TestBed.createComponent(DuplicateCheckInput);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('emits a valid user without writing to the database', async () => {
    const submitted = vi.fn();
    component.valueSubmitted.subscribe(submitted);
    component.type = 'user';
    component.itemControl.setValue('Ada');

    await component.submitValue();

    expect(submitted).toHaveBeenCalledWith('Ada');
    expect(getUsers).not.toHaveBeenCalled();
    expect(createUser).not.toHaveBeenCalled();
  });

  it('does not emit a user already found in the loaded list', async () => {
    const submitted = vi.fn();
    component.valueSubmitted.subscribe(submitted);
    component.type = 'user';
    component.existingItems = ['ada'];
    component.itemControl.setValue('Ada');

    await component.submitValue();

    expect(submitted).not.toHaveBeenCalled();
    expect(createUser).not.toHaveBeenCalled();
    expect(component.isDuplicate).toBe(true);
  });

  it('checks goals only for the selected user before emitting', async () => {
    const submitted = vi.fn();
    component.valueSubmitted.subscribe(submitted);
    component.type = 'goal';
    component.userId = 'user-1';
    component.itemControl.setValue('Run a marathon');

    await component.submitValue();

    expect(getUserGoals).toHaveBeenCalledWith('user-1');
    expect(submitted).toHaveBeenCalledWith('Run a marathon');
  });

  it('blocks a duplicate goal for the selected user', async () => {
    getUserGoals.mockResolvedValue({
      data: [{ goal: 'Run a marathon' }],
      error: null,
    });
    const submitted = vi.fn();
    component.valueSubmitted.subscribe(submitted);
    component.type = 'goal';
    component.userId = 'user-1';
    component.itemControl.setValue('run a marathon');

    await component.submitValue();

    expect(getUserGoals).toHaveBeenCalledWith('user-1');
    expect(submitted).not.toHaveBeenCalled();
    expect(component.isDuplicate).toBe(true);
  });
});

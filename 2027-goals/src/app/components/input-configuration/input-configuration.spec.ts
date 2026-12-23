import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DatabaseService } from '../../../DB/database.service';
import { InputConfigurationComponent } from './input-configuration';

describe('InputConfiguration', () => {
  let component: InputConfigurationComponent;
  let fixture: ComponentFixture<InputConfigurationComponent>;
  const getUsers = vi.fn();

  beforeEach(async () => {
    getUsers.mockReset();
    getUsers.mockResolvedValue({ data: [], error: null });

    await TestBed.configureTestingModule({
      imports: [InputConfigurationComponent],
      providers: [{
        provide: DatabaseService,
        useValue: { getUsers },
      }],
    }).compileComponents();
  });

  it('should create', () => {
    fixture = TestBed.createComponent(InputConfigurationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('loads usernames and uses database IDs in the configuration', async () => {
    getUsers.mockResolvedValue({
      data: [{ id: 42, username: 'Ada' }],
      error: null,
    });

    fixture = TestBed.createComponent(InputConfigurationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.users()).toEqual([{ id: '42', username: 'Ada' }]);
    expect(component.selectedUser()?.username).toBe('Ada');
    expect(component.sourceUserIds()).toEqual(['42']);
  });

  it('adds a newly inserted database user to the selector', async () => {
    getUsers.mockResolvedValue({
      data: [{ id: 42, username: 'Ada' }],
      error: null,
    });

    fixture = TestBed.createComponent(InputConfigurationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();

    fixture.componentRef.setInput('addedUser', {
      id: '43',
      username: 'Bea',
    });
    fixture.detectChanges();

    expect(component.users()).toEqual([
      { id: '42', username: 'Ada' },
      { id: '43', username: 'Bea' },
    ]);
  });
});

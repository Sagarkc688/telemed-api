import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminDashboard } from './admin-dashboard';
import { testProviders } from '../../testing/test-providers';

describe('AdminDashboard', () => {
  let component: AdminDashboard;
  let fixture: ComponentFixture<AdminDashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminDashboard],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDashboard);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should make the biggest value 100% wide', () => {
    const list = [{ total: 10 }, { total: 20 }];
    expect(component.barWidth(20, list, 'total')).toBe(100);
    expect(component.barWidth(10, list, 'total')).toBe(50);
  });

  it('should add up the monthly totals', () => {
    component.monthly = [{ total: 3 }, { total: 4 }];
    expect(component.totalOf('total')).toBe(7);
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Appointments } from './appointments';
import { testProviders } from '../../testing/test-providers';

describe('Appointments', () => {
  let component: Appointments;
  let fixture: ComponentFixture<Appointments>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Appointments],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(Appointments);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should know when filters are in use', () => {
    expect(component.hasFilters()).toBeFalse();
    component.status = 'completed';
    expect(component.hasFilters()).toBeTrue();
  });

  it('should turn a rating into stars', () => {
    expect(component.stars(4)).toBe('★★★★☆');
  });
});

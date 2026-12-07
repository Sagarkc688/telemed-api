import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MyAvailability } from './my-availability';
import { testProviders } from '../../testing/test-providers';

describe('MyAvailability', () => {
  let component: MyAvailability;
  let fixture: ComponentFixture<MyAvailability>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyAvailability],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(MyAvailability);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle a working day on and off', () => {
    component.toggleDay('Mon');
    expect(component.selectedDays).toContain('Mon');
    component.toggleDay('Mon');
    expect(component.selectedDays).not.toContain('Mon');
  });
});

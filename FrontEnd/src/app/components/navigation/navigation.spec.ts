import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Navigation } from './navigation';
import { testProviders } from '../../testing/test-providers';

describe('Navigation', () => {
  let component: Navigation;
  let fixture: ComponentFixture<Navigation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Navigation],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(Navigation);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show Log in when logged out', () => {
    expect(fixture.nativeElement.textContent).toContain('Log in');
  });

  it('should open and close the phone menu', () => {
    component.toggleMenu();
    expect(component.menuOpen).toBeTrue();
    component.closeMenu();
    expect(component.menuOpen).toBeFalse();
  });
});

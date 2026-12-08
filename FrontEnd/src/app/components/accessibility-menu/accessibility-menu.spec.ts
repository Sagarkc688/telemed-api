import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AccessibilityMenu } from './accessibility-menu';
import { Accessibility } from '../../services/accessibility';
import { testProviders } from '../../testing/test-providers';

describe('AccessibilityMenu', () => {
  let component: AccessibilityMenu;
  let fixture: ComponentFixture<AccessibilityMenu>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AccessibilityMenu],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(AccessibilityMenu);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => TestBed.inject(Accessibility).reset());

  it('should open and close the panel', () => {
    component.toggle();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#a11y-panel')).toBeTruthy();
    component.onEscape();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#a11y-panel')).toBeNull();
  });

  it('the text size buttons should change the text size', () => {
    component.toggle();
    fixture.detectChanges();
    const buttons = fixture.nativeElement.querySelectorAll('.size-btn');
    buttons[2].click();
    expect(TestBed.inject(Accessibility).textSize()).toBe('larger');
  });
});

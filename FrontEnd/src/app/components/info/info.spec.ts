import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Info } from './info';
import { testProviders } from '../../testing/test-providers';

describe('Info', () => {
  let fixture: ComponentFixture<Info>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Info],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(Info);
    fixture.detectChanges();
  });

  it('should have a section for every footer link', () => {
    const page = fixture.nativeElement as HTMLElement;
    for (const id of ['privacy', 'terms', 'accessibility', 'contact']) {
      expect(page.querySelector('#' + id)).toBeTruthy();
    }
  });
});

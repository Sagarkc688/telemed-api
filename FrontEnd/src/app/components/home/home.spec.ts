import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Home } from './home';
import { testProviders } from '../../testing/test-providers';

describe('Home', () => {
  let component: Home;
  let fixture: ComponentFixture<Home>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(Home);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show a tile for each of the 6 specialties', () => {
    const tiles = fixture.nativeElement.querySelectorAll('.specialty-tile');
    expect(tiles.length).toBe(6);
  });
});

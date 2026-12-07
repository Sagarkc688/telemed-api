import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestWebService } from './test-web-service';
import { testProviders } from '../../testing/test-providers';

describe('TestWebService', () => {
  let component: TestWebService;
  let fixture: ComponentFixture<TestWebService>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestWebService],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(TestWebService);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

});

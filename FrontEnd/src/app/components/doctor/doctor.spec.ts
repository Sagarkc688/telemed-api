import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Doctor } from './doctor';
import { testProviders } from '../../testing/test-providers';

describe('Doctor', () => {
  let component: Doctor;
  let fixture: ComponentFixture<Doctor>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Doctor],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(Doctor);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

});

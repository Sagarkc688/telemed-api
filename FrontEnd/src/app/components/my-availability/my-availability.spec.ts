import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MyAvailability } from './my-availability';

describe('MyAvailability', () => {
  let component: MyAvailability;
  let fixture: ComponentFixture<MyAvailability>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MyAvailability]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MyAvailability);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

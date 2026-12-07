import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FeedbackForm } from './feedback-form';
import { testProviders } from '../../testing/test-providers';

describe('FeedbackForm', () => {
  let component: FeedbackForm;
  let fixture: ComponentFixture<FeedbackForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FeedbackForm],
      providers: testProviders
    }).compileComponents();

    fixture = TestBed.createComponent(FeedbackForm);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('appointment', { _id: 'c1', appointment: { status: 'completed' } });
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should need at least 1 star', () => {
    expect(component.feedbackForm.valid).toBeFalse();
    component.feedbackForm.controls.rating.setValue(4);
    expect(component.feedbackForm.valid).toBeTrue();
  });

  it('should preview the hovered star', () => {
    component.feedbackForm.controls.rating.setValue(2);
    expect(component.shownRating()).toBe(2);
    component.hovered = 5;
    expect(component.shownRating()).toBe(5);
  });

  it('should refuse a comment over 500 characters', () => {
    component.feedbackForm.controls.comment.setValue('x'.repeat(501));
    expect(component.feedbackForm.controls.comment.valid).toBeFalse();
  });
});

import { Component, Input } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TelemedApi } from '../../services/telemed-api';

/**
 * Star rating and comment for a completed appointment (POST /feedback).
 */
@Component({
  selector: 'app-feedback-form',
  imports: [ReactiveFormsModule],
  templateUrl: './feedback-form.html',
  styleUrl: './feedback-form.css'
})
export class FeedbackForm {
  /**
   * IN: the appointment - we set its feedback after saving, so the parent shows the stars
   */
  @Input({ required: true }) appointment: any;

  /** Feedback form. */
  feedbackForm: any;
  /** Stars. */
  stars = [1, 2, 3, 4, 5];
  /** Words. */
  words = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];
  /** Hovered. */
  hovered: number = 0;          // the star the mouse is over (0 = none)
  /** Saving. */
  saving: boolean = false;
  /** Error message. */
  errorMessage: string = '';

  /** Angular injects the services this class uses. */
  constructor(private formBuilder: FormBuilder, private telemedApi: TelemedApi) {}

  /** Angular lifecycle hook (ngOnInit). */
  ngOnInit() {
    // FE15: FormBuilder - the same rules as the API
    this.feedbackForm = this.formBuilder.group({
      rating: [0, [Validators.min(1), Validators.max(5)]],    // 0 = not chosen yet
      comment: ['', Validators.maxLength(500)]
    });
  }

  /**
   * the stars shown filled: the hovered one while hovering, otherwise the chosen one
   */
  shownRating() {
    return this.hovered || this.feedbackForm.value.rating;
  }

  /** Is invalid. */
  isInvalid(control: string) {
    return this.feedbackForm.controls[control].invalid &&
           this.feedbackForm.controls[control].touched;
  }

  /** Send. */
  send() {
    if (this.feedbackForm.invalid) {
      this.feedbackForm.markAllAsTouched();
      return;
    }
    this.saving = true;
    this.errorMessage = '';

    this.telemedApi.addFeedback(this.appointment._id, this.feedbackForm.value).subscribe({
      next: (response) => {
        this.saving = false;
        // the parent page shows a.feedback as stars - so the form disappears and the stars appear
        this.appointment.feedback = response.feedback;
      },
      error: (error) => {
        this.saving = false;
        // e.g. 409 "Feedback has already been given for this consultation"
        this.errorMessage = error.error?.error || error.error?.message ||
                            "Sorry, we couldn't send your feedback.";
      }
    });
  }
}
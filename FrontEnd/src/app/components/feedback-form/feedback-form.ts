import { Component, Input } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TelemedApi } from '../../services/telemed-api';

/**
 *
 * Star rating and comment for a completed appointment (POST /feedback).
 *
 */
@Component({
  selector: 'app-feedback-form',
  imports: [ReactiveFormsModule],
  templateUrl: './feedback-form.html',
  styleUrl: './feedback-form.css'
})
export class FeedbackForm {
  /**
   *
   * IN: the appointment - we set its feedback after saving, so the parent shows the stars.
   *
   */
  @Input({ required: true }) appointment: any;

  /**
   *
   * The feedback form: star rating and comment.
   *
   */
  feedbackForm: any;

  /**
   *
   * The five stars to choose from.
   *
   */
  stars = [1, 2, 3, 4, 5];

  /**
   *
   * The word shown for each rating (Poor to Excellent).
   *
   */
  words = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

  /**
   *
   * The star the mouse is over, for the preview (0 means none).
   *
   */
  hovered: number = 0;

  /**
   *
   * True while a request is being sent, so the button is disabled and cannot be pressed twice.
   *
   */
  saving: boolean = false;

  /**
   *
   * Error message shown when the API call fails (empty means no error).
   *
   */
  errorMessage: string = '';

  /**
   *
   * Gets the form builder and the API service.
   *
   */
  constructor(private formBuilder: FormBuilder, private telemedApi: TelemedApi) {}

  /**
   *
   * Builds the feedback form.
   *
   */
  ngOnInit() {
    // FE15: FormBuilder - the same rules as the API
    this.feedbackForm = this.formBuilder.group({
      rating: [0, [Validators.min(1), Validators.max(5)]],    // 0 = not chosen yet
      comment: ['', Validators.maxLength(500)]
    });
  }

  /**
   *
   * The stars shown filled: the hovered one while hovering, otherwise the chosen one.
   *
   */
  shownRating() {
    return this.hovered || this.feedbackForm.value.rating;
  }

  /**
   *
   * Checks whether a form field should show its error message (it is invalid and has been touched).
   *
   * @param control The form control to check.
   *
   */
  isInvalid(control: string) {
    return this.feedbackForm.controls[control].invalid &&
           this.feedbackForm.controls[control].touched;
  }

  /**
   *
   * Sends the feedback to the API (POST /feedback) and tells the parent it was saved.
   *
   */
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
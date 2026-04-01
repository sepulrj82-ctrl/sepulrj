import {Component, Input} from '@angular/core';
import {NgClass, NgIf} from "@angular/common";

@Component({
  selector: 'app-btn-spinner',
  standalone: true,
  imports: [
    NgIf,
    NgClass
  ],
  templateUrl: './btn-spinner.component.html',
  styleUrl: './btn-spinner.component.scss'
})
export class BtnSpinnerComponent {
  @Input() start = false;
  @Input() text = 'Submit';
  @Input() icon = null;
  @Input() iconPosition: 'start' | 'end' = 'start';
  @Input() btnClass = '';
  @Input() disabled = false;
  @Input() type: 'button' | 'submit' | 'reset' = 'button';
    @Input() isLoading: boolean = false; // Name is 'isLoading'
}

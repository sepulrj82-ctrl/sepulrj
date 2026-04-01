import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import {FormsModule} from "@angular/forms";

@Component({
  standalone: true,
  selector: 'app-otp-input',
  templateUrl: './otp-input.component.html',
  imports: [
    FormsModule
  ],
  styleUrls: ['./otp-input.component.scss']
})
export class OtpInputComponent implements OnInit {
  @Input() length = 6;
  @Input() disabled = false;
  @Input() autofocus = true;
  @Output() otpChange = new EventEmitter<string>();
  @Output() complete = new EventEmitter<string>();

  otpArray: string[] = [];

  ngOnInit() {
    this.otpArray = new Array(this.length).fill('');
  }

  onInput(event: any, index: number) {
    const input = event.target;
    const value = input.value;

    if (value.length > 1) {
      input.value = value.charAt(0);
      this.otpArray[index] = value.charAt(0);
    }

    if (value && index < this.length - 1) {
      const nextInput = input.nextElementSibling;
      if (nextInput) nextInput.focus();
    }

    this.emitChanges();
  }

  onKeyDown(event: KeyboardEvent, index: number) {
    const input = event.target as HTMLInputElement;

    if (event.key === 'Backspace' && !input.value && index > 0) {
      const prevInput = input.previousElementSibling as HTMLInputElement;
      if (prevInput) prevInput.focus();
    }
  }

  private emitChanges() {
    const otp = this.otpArray.join('');
    this.otpChange.emit(otp);

    if (otp.length === this.length && !otp.includes('')) {
      this.complete.emit(otp);
    }
  }
}

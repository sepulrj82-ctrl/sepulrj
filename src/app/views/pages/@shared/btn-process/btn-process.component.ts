import {Component, Input} from '@angular/core';
import {NgClass, NgIf} from "@angular/common";

@Component({
  selector: 'app-btn-process',
  standalone: true,
  imports: [
    NgIf,
    NgClass
  ],
  templateUrl: './btn-process.component.html',
  styleUrl: './btn-process.component.scss'
})
export class BtnProcessComponent {
  @Input() start = false;
  @Input() text = 'Submit';
  @Input() icon = null;
  @Input() iconPosition: 'start' | 'end' = 'start';
  @Input() btnClass = '';
  @Input() disabled = false;
}

// stepper.component.ts
import {Component, EventEmitter, Input, Output} from '@angular/core';
import {CommonModule} from '@angular/common';

interface Step {
    number: number;
    label: string;
}

@Component({
    selector: 'app-circle-stepper',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './circle-stepper.component.html',
    styleUrls: ['./circle-stepper.component.scss']
})
export class CircleStepperComponent {
    @Input() currentStep = 1;
    @Input() totalSteps = 4;
    @Output() nextStepEvent = new EventEmitter<void>();
    @Output() previousStepEvent = new EventEmitter<void>();

    @Input()
    steps: Step[] = [
        {number: 1, label: 'Account'},
        {number: 2, label: 'OTP'},
        {number: 3, label: 'Security'},
        {number: 4, label: 'Complete'}
    ]

    get progressPercentage(): number {
        return ((this.currentStep - 1) / (this.totalSteps - 1)) * 100;
    }

    nextStep(): void {
        this.nextStepEvent.emit();
    }

    previousStep(): void {
        this.previousStepEvent.emit();
    }
}

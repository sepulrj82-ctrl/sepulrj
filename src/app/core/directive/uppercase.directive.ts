import { Directive, ElementRef, HostListener } from "@angular/core";

@Directive({
  selector: "[appUppercase]",
  standalone: true,
})
export class UppercaseDirective {
  constructor(private el: ElementRef) {}

  @HostListener("input", ["$event"]) onInputChange(event: Event) {
    const input = event.target as HTMLInputElement;
    const uppercased = input.value.toUpperCase();
    const cursorPos = input.selectionStart || 0;

    input.value = uppercased;
    input.setSelectionRange(cursorPos, cursorPos); // keep cursor position

    const nativeInput = this.el.nativeElement;
    nativeInput.dispatchEvent(new Event("input")); // update ngModel
  }
}

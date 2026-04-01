import { Component, Input } from "@angular/core";
import { TrackerStep } from "@views/pages/@shared/tracker/tracker.model";
import { DatePipe, JsonPipe, NgClass, NgForOf } from "@angular/common";

@Component({
  selector: "app-tracker",
  standalone: true,
  imports: [NgClass, NgForOf, JsonPipe, DatePipe],
  templateUrl: "./tracker.component.html",
  styleUrl: "./tracker.component.scss",
})
export class TrackerComponent {
  @Input() steps: TrackerStep[] = [];
}

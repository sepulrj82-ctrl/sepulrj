import { Component, Input, OnInit } from "@angular/core";
import { NgbActiveModal } from "@ng-bootstrap/ng-bootstrap";
import { FormsModule } from "@angular/forms";
import { NgForOf } from "@angular/common";
import { TranslatePipe } from "@ngx-translate/core";
import { ColumnOptionDto } from "../../../../@services/gen";

@Component({
  selector: "app-export-column-modal",
  standalone: true,
  imports: [FormsModule, NgForOf, TranslatePipe],
  templateUrl: "./export-column-modal.component.html",
  styleUrl: "./export-column-modal.component.scss",
})
export class ExportColumnModalComponent implements OnInit {
  @Input() columns: ColumnOptionDto[] = [];
  allSelected = true;

  constructor(public activeModal: NgbActiveModal) {}

  ngOnInit() {
    this.allSelected = this.columns.every((col) => col.selected);
  }

  toggleSelectAll(event: any) {
    this.allSelected = event.target.checked;
    this.columns.forEach((col) => (col.selected = this.allSelected));
  }

  onIndividualChange() {
    this.allSelected = this.columns.every((col) => col.selected);
  }

  hasSelectedColumn(): boolean {
    return this.columns.some((col) => col.selected);
  }

  confirm() {
    const selected = this.columns
      .filter((col) => col.selected)
      .map((col) => ({
        key: col.key,
        label: col.label,
      }));
    this.activeModal.close(selected);
  }
}

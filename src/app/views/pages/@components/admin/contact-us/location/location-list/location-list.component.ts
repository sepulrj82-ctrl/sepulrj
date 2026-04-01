import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { TranslatePipe } from "@ngx-translate/core";
import {
  ContactUsControllerService
} from "@services/gen";
import {BtnSpinnerComponent} from "@views/pages/@shared/btn-spinner/btn-spinner.component";
import {SweetAlertService} from "@services/sweet-alert.service";
import {LangService} from "@services/lang.service";
import {NgbDropdown, NgbDropdownMenu, NgbDropdownToggle, NgbPagination} from "@ng-bootstrap/ng-bootstrap";
import {SpinnerComponent} from "@views/pages/@shared/spinner/spinner.component";
import {CardContentComponent} from "@views/pages/@shared/card/card-content/card-content.component";
import {CardComponent} from "@views/pages/@shared/card/card/card.component";

@Component({
  selector: "app-location-list",
  standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        TranslatePipe,
        BtnSpinnerComponent,
        NgbPagination,
        NgbDropdown,
        NgbDropdownMenu,
        NgbDropdownToggle,
        SpinnerComponent,
        RouterLink,
        RouterLinkActive,
        CardContentComponent,
        CardComponent
    ],
  templateUrl: "./location-list.component.html",
  styleUrl: "./location-list.component.scss",
})
export class LocationListComponent implements OnInit {
  page: any; // Guna 'any' untuk matikan semakan jenis data yang cerewet
  currentPage = 1;
  pageSizes: number[] = [10, 20, 30];
  pageSize = 10;
  isLoading: boolean = false;
  filterSearch: string = "";

  constructor(
      private cus: ContactUsControllerService,
      private router: Router,
      private sa: SweetAlertService,
      public langService: LangService,
  ) {}

  ngOnInit() {
    this.getPage();
  }

  // Fungsi untuk update nombor jujukan (seq)
  onSequenceChange(loc: any) {
    this.isLoading = true;
    this.cus.upsertContactLocationPost({ body: loc } as any).subscribe({
      next: () => {
        this.isLoading = false;
        this.getPage(); // Refresh supaya table susun balik ikut seq baru
      },
      error: (err: any) => {
        this.isLoading = false;
        this.sa.errorMessage("update", err?.error?.message || "Gagal kemaskini.");
      }
    });
  }

  getPage() {
    this.isLoading = true;
    const command = {
      filter: this.filterSearch,
      pageRequest: {
        page: this.currentPage - 1,
        size: this.pageSize,
        orders: [
          { property: "seq", direction: "ASC" }, // Ikut nama dalam DTO kau
          { property: "id", direction: "ASC" }
        ],
      },
    } as any;

    this.cus.getPagedContactLocationPost(command).subscribe({
      next: (res) => {
        this.page = res;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  onEdit(data: any) {
    this.router.navigateByUrl("/admin/contact-us/location/edit?id=" + data.id);
  }

  onPageSizeChange() {
    this.getPage();
  }

  onDelete(data: any) {
    this.sa.confirmAction("delete").then((result) => {
      if (result.isConfirmed) {
        this.cus.deleteContactLocationPost(data.id).subscribe({
          next: () => {
            this.sa.successMessage("delete");
            this.getPage();
          },
          error: (err: any) => {
            this.sa.errorMessage("delete", err?.error?.message);
          }
        });
      }
    });
  }
}
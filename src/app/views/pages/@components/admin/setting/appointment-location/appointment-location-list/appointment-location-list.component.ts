import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe, NgClass, NgForOf } from "@angular/common";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { TranslatePipe } from "@ngx-translate/core";
import { BtnSpinnerComponent } from "../../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../../@shared/card/card-content/card-content.component";
import { TranslateRegistrationStatusPipe } from "../../../../../../../core/pipe/translate-registration-status.pipe";
import {
  EAppointmentLocationControllerService,
  EAppointmentLocationDto,
  GetPagedEAppointmentQuery,
  GetPagedPointOfInterestQuery,
  PageEAppointmentLocationDto,
  PagePointOfInterestDto,
  PointOfInterestControllerService,
  PointOfInterestDto,
  UpsertPointOfinterestCommand,
} from "../../../../../../../@services/gen";
import { NgbPagination } from "@ng-bootstrap/ng-bootstrap";
import { SpinnerComponent } from "../../../../../@shared/spinner/spinner.component";
import { LocalStorageService } from "../../../../../../../@services/local-storage.service";
import { SweetAlertService } from "../../../../../../../@services/sweet-alert.service";

@Component({
  selector: "app-appointment-location-list",
  standalone: true,
  imports: [
    FormsModule,
    NgForOf,
    NgClass,
    RouterLink,
    RouterLinkActive,
    TranslatePipe,
    BtnSpinnerComponent,
    CardComponent,
    CardContentComponent,
    TranslateRegistrationStatusPipe,
    NgbPagination,
    SpinnerComponent,
    DatePipe,
  ],
  templateUrl: "./appointment-location-list.component.html",
  styleUrl: "./appointment-location-list.component.scss",
})
export class AppointmentLocationListComponent implements OnInit {
  page: PageEAppointmentLocationDto; // Store all data from API
  currentPage = 1; // Current page number
  pageSizes: number[] = [10, 20, 30]; // Dropdown options
  pageSize = 10; // Items per page
  isLoading: boolean = false;
  userDto: any;

  filterSearch: string = "";

  constructor(
    private service: EAppointmentLocationControllerService,
    private ls: LocalStorageService,
    private router: Router,
    private sweetAlertService: SweetAlertService,
  ) {}

  ngOnInit() {
    this.getPage();
  }

  onSearch() {
    if (this.isLoading) {
      return;
    }

    this.getPage();
  }

  onReset() {
    this.filterSearch = "";
    this.getPage();
  }

  getPage() {
    this.isLoading = true;

    const command = {
      filter: this.filterSearch,
      pageRequest: {
        page: this.currentPage - 1,
        size: this.pageSize,
        orders: [{ property: "id", direction: "ASC" }],
      },
    } as GetPagedEAppointmentQuery;

    this.service.getPagedEAppointmentLocationPost(command).subscribe(
      (res) => {
        this.page = res;
        this.isLoading = false;
      },
      (error) => {
        this.isLoading = false;
      },
    );
  }

  view(data) {
    this.router.navigateByUrl(
      "/admin/setting/appointment-location/create?id=" + data.id,
    );
  }

  onPageSizeChange() {
    this.getPage();
  }

  onDelete(data: EAppointmentLocationDto) {
    this.sweetAlertService.confirmAction("delete").then((result) => {
      if (result.isConfirmed) {
        this.service.deleteEAppointmentLocationPost(data.id).subscribe(
          (res) => {
            this.sweetAlertService.successMessage("delete");
            this.getPage();
          },
          (error) => {
            this.sweetAlertService.errorMessage(
              "delete",
              error?.error?.message,
            );
          },
        );
      } else {
      }
    });
  }
}

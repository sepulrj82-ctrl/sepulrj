import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe, NgClass, NgForOf } from "@angular/common";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { TranslatePipe } from "@ngx-translate/core";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { TranslateRegistrationStatusPipe } from "../../../../../../core/pipe/translate-registration-status.pipe";
import {
  AppMediaControllerService,
  AppMediaDto,
  GetPagedAppMediaQuery,
  PageAppMediaDto,
} from "../../../../../../@services/gen";
import { NgbPagination } from "@ng-bootstrap/ng-bootstrap";
import { SpinnerComponent } from "../../../../@shared/spinner/spinner.component";
import { LocalStorageService } from "../../../../../../@services/local-storage.service";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { LangService } from "../../../../../../@services/lang.service";

@Component({
  selector: "app-banner-management-list",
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
  templateUrl: "./banner-management-list.component.html",
  styleUrl: "./banner-management-list.component.scss",
})
export class BannerManagementListComponent implements OnInit {
  page: PageAppMediaDto; // Store all data from API
  currentPage = 1; // Current page number
  pageSizes: number[] = [10, 20, 30]; // Dropdown options
  pageSize = 10; // Items per page
  isLoading: boolean = false;
  userDto: any;

  filterSearch: string = "";

  constructor(
      private appMediaService: AppMediaControllerService,
      private ls: LocalStorageService,
      private router: Router,
      private sa: SweetAlertService,
      public langService: LangService,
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
    } as GetPagedAppMediaQuery;

    this.appMediaService.getPagedAppMediaPost(command).subscribe(
        (res) => {
          this.page = res;
          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
          console.error("Error loading app media list:", error);
        },
    );
  }

  view(data: AppMediaDto) {
    this.router.navigateByUrl("/admin/banner-management/edit?id=" + data.id);
  }

  onPageSizeChange() {
    this.getPage();
  }

  onDelete(data: AppMediaDto) {
    this.sa.confirmAction("delete").then((result) => {
      if (result.isConfirmed && data.id) {
        this.appMediaService.deleteAppMediaPost(data.id).subscribe(
            (res) => {
              this.sa.successMessage("delete");
              this.getPage();
            },
            (error) => {
              this.sa.errorMessage("delete", error?.error?.message);
            },
        );
      }
    });
  }

  fallbackImage = "assets/images/logo/MyWIRA.png";

  handleImgError(event: Event): void {
    const target = event.target as HTMLImageElement;

    // Avoid re-triggering error if fallback also fails
    if (target.src.indexOf(this.fallbackImage) === -1) {
      target.src = this.fallbackImage;
    }
  }
}

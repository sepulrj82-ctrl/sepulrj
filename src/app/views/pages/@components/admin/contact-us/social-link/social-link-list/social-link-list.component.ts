import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe, NgClass, NgForOf } from "@angular/common";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { TranslatePipe } from "@ngx-translate/core";
import {
  ContactLocationDto, ContactUsControllerService, GetPagedContactLinkQuery, PageContactLinkDto
} from "@services/gen";
import {BtnSpinnerComponent} from "@views/pages/@shared/btn-spinner/btn-spinner.component";
import {CardComponent} from "@views/pages/@shared/card/card/card.component";
import {CardContentComponent} from "@views/pages/@shared/card/card-content/card-content.component";
import {TranslateRegistrationStatusPipe} from "@core/pipe/translate-registration-status.pipe";
import {LocalStorageService} from "@services/local-storage.service";
import {SweetAlertService} from "@services/sweet-alert.service";
import {LangService} from "@services/lang.service";
import {NgbDropdown, NgbDropdownMenu, NgbDropdownToggle, NgbPagination} from "@ng-bootstrap/ng-bootstrap";
import {SpinnerComponent} from "@views/pages/@shared/spinner/spinner.component";

@Component({
  selector: "app-social-link-list",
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
        DatePipe,
        NgbPagination,
        NgbDropdown,
        NgbDropdownMenu,
        NgbDropdownToggle,
        SpinnerComponent,
    ],
  templateUrl: "./social-link-list.component.html",
  styleUrl: "./social-link-list.component.scss",
})
export class SocialLinkListComponent implements OnInit {
  page: PageContactLinkDto; // Store all data from API
  currentPage = 1; // Current page number
  pageSizes: number[] = [10, 20, 30]; // Dropdown options
  pageSize = 10; // Items per page
  isLoading: boolean = false;
  filterSearch: string = "";
  fallbackImage = "/images/others/placeholder.jpg";

  constructor(
    private cus: ContactUsControllerService,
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
    } as GetPagedContactLinkQuery;

    this.cus.getPagedContactLinkPost(command).subscribe(
      (res) => {
        this.page = res;
        this.isLoading = false;
      },
      (error) => {
        this.isLoading = false;
      },
    );
  }

  onEdit(data: ContactLocationDto) {
    this.router.navigateByUrl("/admin/contact-us/social-link/edit?id=" + data.id);
  }

  onPageSizeChange() {
    this.getPage();
  }

  onDelete(data: ContactLocationDto) {
    this.sa.confirmAction("delete").then((result) => {
      if (result.isConfirmed) {
        this.cus.deleteContactLinkPost(data.id).subscribe(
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

  handleImgError(event: Event): void {
    const target = event.target as HTMLImageElement;

    // Avoid re-triggering error if fallback also fails
    if (target.src.indexOf(this.fallbackImage) === -1) {
      target.src = this.fallbackImage;
    }
  }
}

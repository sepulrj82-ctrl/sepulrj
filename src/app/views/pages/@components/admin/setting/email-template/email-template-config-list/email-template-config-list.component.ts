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
  EmailTemplateConfigControllerService,
  GetPagedEmailTemplateConfigQuery,
  PageEmailTemplateConfig,
  EmailTemplateConfig,
  UpsertEmailTemplateConfigCommand,
} from "../../../../../../../@services/gen";
import { NgbPagination } from "@ng-bootstrap/ng-bootstrap";
import { SpinnerComponent } from "../../../../../@shared/spinner/spinner.component";
import { LocalStorageService } from "../../../../../../../@services/local-storage.service";
import { SweetAlertService } from "../../../../../../../@services/sweet-alert.service";

@Component({
  selector: "app-email-template-config-list",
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
  templateUrl: "./email-template-config-list.component.html",
  styleUrl: "./email-template-config-list.component.scss",
})
export class EmailTemplateConfigListComponent implements OnInit {
  page: PageEmailTemplateConfig; // Store all data from API
  currentPage = 1; // Current page number
  pageSizes: number[] = [10, 20, 30]; // Dropdown options
  pageSize = 10; // Items per page
  isLoading: boolean = false;
  userDto: any;

  filterSearch: string = "";

  constructor(
    private emailTemplateConfigControllerService: EmailTemplateConfigControllerService,
    private ls: LocalStorageService,
    private router: Router,
    private sweetAlertService: SweetAlertService,
  ) {}

  ngOnInit() {
    this.getPage();
  }

  get resultStart(): number {
      if (!this.page || this.page.totalElements === 0) {
          return 0;
      }
      return (this.currentPage -1) * this.pageSize + 1;
  }

  get resultEnd(): number {
      if (!this.page || this.page.totalElements === 0) {
          return 0;
      }
      const end = this.currentPage * this.pageSize;
      return Math.min(end, this.page.totalElements)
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
    } as GetPagedEmailTemplateConfigQuery;

    this.emailTemplateConfigControllerService
      .getPagedEmailTemplateConfigPost(command)
      .subscribe(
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
      "/admin/setting/emailConfig/create?id=" + data.id,
    );
  }

  onPageSizeChange() {
    this.getPage();
  }

  prepare(data: EmailTemplateConfig): UpsertEmailTemplateConfigCommand {
    let _model: EmailTemplateConfig = { ...data } as EmailTemplateConfig;

    _model.deleted = true;

    return { emailTemplateConfig: _model };
  }
  onDelete(data: EmailTemplateConfig) {
    this.sweetAlertService.confirmAction("delete").then((result) => {
      if (result.isConfirmed) {
        const _command = this.prepare(data);

        this.emailTemplateConfigControllerService
          .upsertEmailTemplateConfigPost(_command)
          .subscribe(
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

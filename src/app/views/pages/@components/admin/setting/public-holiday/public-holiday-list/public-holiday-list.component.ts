import {Component, OnInit} from "@angular/core";
import {FormsModule} from "@angular/forms";
import {DatePipe, NgClass, NgForOf} from "@angular/common";
import {Router, RouterLink, RouterLinkActive} from "@angular/router";
import {TranslatePipe} from "@ngx-translate/core";
import {BtnSpinnerComponent} from "../../../../../@shared/btn-spinner/btn-spinner.component";
import {CardComponent} from "../../../../../@shared/card/card/card.component";
import {CardContentComponent} from "../../../../../@shared/card/card-content/card-content.component";
import {TranslateRegistrationStatusPipe} from "../../../../../../../core/pipe/translate-registration-status.pipe";
import {
    GetPagedPublicHolidayQuery, PagePublicHolidayDto,
    PublicHolidayControllerService,
    PublicHolidayDto,
    UpsertPublicHolidayCommand,
} from "../../../../../../../@services/gen";
import {NgbPagination} from "@ng-bootstrap/ng-bootstrap";
import {SpinnerComponent} from "../../../../../@shared/spinner/spinner.component";
import {LocalStorageService} from "../../../../../../../@services/local-storage.service";
import {SweetAlertService} from "../../../../../../../@services/sweet-alert.service";

@Component({
    selector: "app-public-holiday-list",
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
    templateUrl: "./public-holiday-list.component.html",
    styleUrl: "./public-holiday-list.component.scss",
})
export class PublicHolidayListComponent implements OnInit {
    page: PagePublicHolidayDto; // Store all data from API
    currentPage = 1; // Current page number
    pageSizes: number[] = [10, 20, 30]; // Dropdown options
    pageSize = 10; // Items per page
    isLoading: boolean = false;
    userDto: any;
    filterSearch: string = "";

    constructor(
        private rt: Router,
        private ls: LocalStorageService,
        private sa: SweetAlertService,
        private ph: PublicHolidayControllerService,
    ) {
    }

    ngOnInit() {
        this.getPage();
    }

    get resultStart(): number {
        if (!this.page || this.page.totalElements === 0) {
            return 0;
        }
        return (this.currentPage - 1) * this.pageSize + 1;
    }

    get resultEnd(): number {
        if (!this.page || this.page.totalElements === 0) {
            return 0;
        }
        const end = this.currentPage * this.pageSize;
        return Math.min(end, this.page.totalElements);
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
                orders: [{property: "id", direction: "ASC"}],
            },
        } as GetPagedPublicHolidayQuery;

        this.ph
            .getPagedPublicHolidayPost(command)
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
        this.rt.navigateByUrl("/admin/setting/public-holiday/create?id=" + data.id);
    }

    onPageSizeChange() {
        this.getPage();
    }

    prepare(data: PublicHolidayDto): UpsertPublicHolidayCommand {
        let _model: PublicHolidayDto = {...data} as PublicHolidayDto;
        return {publicHoliday: _model};
    }

    onDelete(data: PublicHolidayDto) {
        this.sa.confirmAction("delete").then((result) => {
            if (result.isConfirmed) {
                const _command = this.prepare(data);

                this.ph
                    .upsertPublicHolidayPost(_command)
                    .subscribe(
                        (res) => {
                            this.sa.successMessage("delete");
                            this.getPage();
                        },
                        (error) => {
                            this.sa.errorMessage(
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

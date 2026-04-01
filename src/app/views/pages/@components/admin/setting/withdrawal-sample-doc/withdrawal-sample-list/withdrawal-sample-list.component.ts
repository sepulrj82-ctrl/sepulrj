import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe, NgClass, NgForOf, NgIf } from "@angular/common";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { TranslatePipe } from "@ngx-translate/core";
import { HttpClient } from "@angular/common/http";
import { NgbPagination, NgbDropdownModule } from "@ng-bootstrap/ng-bootstrap";

import { BtnSpinnerComponent } from "../../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../../@shared/card/card-content/card-content.component";
import { SpinnerComponent } from "../../../../../@shared/spinner/spinner.component";
import { SweetAlertService } from "../../../../../../../@services/sweet-alert.service";

import {
    WithdrawalSampleDocumentControllerService,
    GetPagedWithdrawalSampleDocumentQuery,
    PageWithdrawalSampleDocument,
    WithdrawalSampleDocument,
} from "../../../../../../../@services/gen";

@Component({
    selector: "app-withdrawal-sample-list",
    standalone: true,
    imports: [
        FormsModule,
        NgForOf,
        NgIf,
        NgClass,
        RouterLink,
        RouterLinkActive,
        TranslatePipe,
        BtnSpinnerComponent,
        NgbPagination,
        NgbDropdownModule,
        SpinnerComponent,

    ],
    templateUrl: "./withdrawal-sample-list.component.html",
    styleUrl: "./withdrawal-sample-list.component.scss",
})
export class WithdrawalSampleListComponent implements OnInit {
    page: PageWithdrawalSampleDocument;

    currentPage = 1;
    pageSizes: number[] = [10, 20, 30];
    pageSize = 10;
    isLoading: boolean = false;

    filterSearch: string = "";
    filterType: string = "";

    withdrawalTypeList: string[] = ['HOUSING', 'HAJJ', 'EDUCATION', 'PROGRAMH', 'FIFTY_YEAR', 'VOLUNTARY', 'END_OF_SERVICE', 'DISABILITY', 'DORMANT', 'DEATH'];

    constructor(
        private rt: Router,
        private sa: SweetAlertService,
        private wsService: WithdrawalSampleDocumentControllerService,
        private http: HttpClient
    ) {}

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
        return Math.min(this.currentPage * this.pageSize, this.page.totalElements);
    }

    onSearch() {
        this.currentPage = 1;
        this.getPage();
    }

    onReset() {
        this.filterSearch = "";
        this.filterType = "";
        this.onSearch();
    }

    getPage() {
        this.isLoading = true;

        const command: any = {
            filter: this.filterSearch,
            withdrawalType: this.filterType,
            pageRequest: {
                page: this.currentPage - 1,
                size: this.pageSize,
            },
        };

        this.wsService
            .getPagedWithdrawalSampleDocumentPost(command)
            .subscribe(
                (res) => {
                    this.page = res;
                    this.isLoading = false;
                },
                (error) => {
                    this.isLoading = false;
                    console.error(error);
                },
            );
    }

    onPageSizeChange() {
        this.currentPage = 1;
        this.getPage();
    }

    view(data: WithdrawalSampleDocument) {
        this.rt.navigateByUrl("/admin/setting/withdrawal-sample-doc/create?id=" + data.id);
    }

    openDocument(data: WithdrawalSampleDocument) {
        if (!data || !data.id) {
            this.sa.errorMessage("reject", "Dokumen tidak dijumpai.");
            return;
        }

        if (data.status === false) {
            this.sa.errorMessage("reject", "Document is Inactive. Cannot be viewed.");
            return;
        }

        const currentOrigin = window.location.origin;
        const url = `${currentOrigin}/api/withdrawalSampleDocument/downloadDocument?id=${data.id}`;

        window.open(url, '_blank');
    }

    onDelete(data: WithdrawalSampleDocument) {
        this.sa.confirmAction("delete").then((result) => {
            if (result.isConfirmed) {
                this.wsService.deleteWithdrawalSampleDocumentDelete(data.id)
                    .subscribe(
                        (res) => {
                            this.sa.successMessage("delete");
                            this.getPage();
                        },
                        (error) => {
                            this.sa.errorMessage(
                                "reject",
                                error?.error?.message || "Error deleting document",
                            );
                        },
                    );
            }
        });
    }
}
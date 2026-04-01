import {Component, OnInit} from "@angular/core";
import {FormsModule} from "@angular/forms";
import {NgClass, NgForOf, NgIf, UpperCasePipe} from "@angular/common";
import {Router, RouterLink, RouterLinkActive} from "@angular/router";
import {
    GetPagedNomineeQuery,
    NomineeControllerService,
    PageNomineeDto,
    UserDto,
} from "../../../../../../../@services/gen";
import {NgbPagination} from "@ng-bootstrap/ng-bootstrap";
import {BtnSpinnerComponent} from "../../../../../@shared/btn-spinner/btn-spinner.component";
import {SpinnerComponent} from "../../../../../@shared/spinner/spinner.component";
import {CardComponent} from "../../../../../@shared/card/card/card.component";
import {CardHeaderComponent} from "../../../../../@shared/card/card-header/card-header.component";
import {CardContentComponent} from "../../../../../@shared/card/card-content/card-content.component";
import {TranslateRegistrationStatusPipe} from "../../../../../../../core/pipe/translate-registration-status.pipe";
import {AuthService} from "../../../../../../../@services/auth-service";
import {TranslatePipe} from "@ngx-translate/core";

@Component({
    selector: "app-nominee-list",
    standalone: true,
    imports: [
        FormsModule,
        NgForOf,
        RouterLink,
        RouterLinkActive,
        NgClass,
        NgbPagination,
        BtnSpinnerComponent,
        SpinnerComponent,
        CardComponent,
        CardHeaderComponent,
        CardContentComponent,
        CardHeaderComponent,
        TranslateRegistrationStatusPipe,
        TranslatePipe,
        NgIf,
        UpperCasePipe
    ],
    templateUrl: "./nominee-list.component.html",
    styleUrl: "./nominee-list.component.scss",
})
export class NomineeListComponent implements OnInit {
    page: PageNomineeDto; // Store all data from API
    userDto: UserDto;
    currentPage = 1; // Current page number
    pageSizes: number[] = [10, 20, 30]; // Dropdown options
    pageSize = 10; // Items per page
    isLoading: boolean = false;

    filterSearch: string = "";

    constructor(
        private nomineeControllerService: NomineeControllerService,
        private router: Router,
        private authService: AuthService,
    ) {
    }

    ngOnInit() {
        this.userDto = this.authService.getUser();
        this.getPage();
    }

    getPage() {
        this.isLoading = true;
        const command = {
            userId: this.userDto.id,
            filter: this.filterSearch,
            pageRequest: {
                page: this.currentPage - 1,
                size: this.pageSize,
                orders: [{property: "id", direction: "ASC"}],
            },
        } as GetPagedNomineeQuery;

        this.nomineeControllerService.getPagedNomineePost(command).subscribe(
            (res) => {
                this.page = res;
                this.isLoading = false;
            },
            (error) => {
                this.isLoading = false;
            },
        );
    }

    onPageSizeChange() {
        this.getPage();
    }

    viewNominee(user: UserDto) {
        this.router.navigateByUrl(
            "/user-profile/profile/nominee/view?id=" + user.id,
        );
    }

    onReset() {
        this.filterSearch = "";
        this.getPage();
    }

    protected readonly UserDto = UserDto;

    onCreate() {
        this.router.navigateByUrl("/user-profile/profile/nominee/create");
    }
}

import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { NgIf, NgSwitch, NgSwitchCase, DatePipe, NgClass } from "@angular/common";
import {
    NgbAlert, NgbNav, NgbNavContent, NgbNavItem,
    NgbNavLink, NgbNavOutlet
} from "@ng-bootstrap/ng-bootstrap";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import {
    ContributorControllerService,
    UserControllerService,
    UserDto,
} from "../../../../../../@services/gen";
import { CardHeaderComponent } from "../../../../@shared/card/card-header/card-header.component";
import { CardComponent } from "../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../@shared/card/card-content/card-content.component";
import { CardFooterComponent } from "../../../../@shared/card/card-footer/card-footer.component";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { TranslateModule } from "@ngx-translate/core";
import { BtnProcessComponent } from "../../../../@shared/btn-process/btn-process.component";

@Component({
    selector: "app-users-view",
    standalone: true,
    imports: [
        FormsModule, RouterLink, NgIf, NgClass, CardHeaderComponent,
        CardComponent, CardContentComponent, CardFooterComponent,
        NgSwitch, NgSwitchCase, NgbAlert, TranslateModule,
        BtnProcessComponent, NgbNav, NgbNavItem, NgbNavLink,
        NgbNavContent, NgbNavOutlet, DatePipe,
    ],
    templateUrl: "./users-view.component.html",
    styleUrl: "./users-view.component.scss",
})
export class UsersViewComponent implements OnInit {
    uuid: string | null = null;
    userDto?: UserDto;
    isLoading: boolean = false;
    isSubmitting: boolean = false;
    isLcmsLink: boolean = false;
    activeTab: number = 1;

    // WAJIB: Supaya template kenal enum
    protected readonly UserDto = UserDto;

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private userControllerService: UserControllerService,
        private sweetAlertService: SweetAlertService,
        private contributorControllerService: ContributorControllerService,
    ) {}

    ngOnInit(): void {
        this.route.queryParams.subscribe((params) => {
            this.uuid = params["userUuid"] || null;
            if (this.uuid) {
                this.getUser();
                this.getContributorAccount(this.uuid);
            }
        });
    }

    getUser() {
        this.isLoading = true;
        this.userControllerService.getUserByUuidGet(this.uuid!).subscribe({
            next: (res) => {
                this.userDto = res;
                this.isLoading = false;
            },
            error: () => this.isLoading = false
        });
    }

    onActivate() {
        if (this.isSubmitting || !this.userDto) return;
        this.userDto.active ? this.deactivateAccount() : this.activateAccount();
    }

    activateAccount() {
        this.sweetAlertService.confirmActivateAction("activate").then((result) => {
            if (result.isConfirmed) {
                this.isSubmitting = true;
                this.userControllerService.activateUserPost({ userUuid: this.userDto!.uuid! }).subscribe({
                    next: (res) => {
                        this.userDto = res;
                        this.isSubmitting = false;
                        this.sweetAlertService.successMessage("update");
                    },
                    error: () => this.isSubmitting = false
                });
            }
        });
    }

    deactivateAccount() {
        this.sweetAlertService.confirmActivateAction("deactivate").then((result) => {
            if (result.isConfirmed) {
                this.isSubmitting = true;
                this.userControllerService.deactivateUserPost({ userUuid: this.userDto!.uuid! }).subscribe({
                    next: (res) => {
                        this.userDto = res;
                        this.isSubmitting = false;
                        this.sweetAlertService.successMessage("update");
                    },
                    error: () => this.isSubmitting = false
                });
            }
        });
    }

    onEdit() {
        this.router.navigateByUrl("/admin/users/edit?userUuid=" + this.uuid);
    }

    getContributorAccount(userUuid: string) {
        this.contributorControllerService.getPagedContributorAccountGet(userUuid, "").subscribe({
            next: (res) => this.isLcmsLink = res.length > 0
        });
    }
}
import { Component, OnInit } from "@angular/core";
import {NgClass, NgForOf, NgIf, NgStyle} from "@angular/common";
import { Router } from "@angular/router";
import {TranslatePipe} from "@ngx-translate/core";
import {ContributorService} from "../../../../../@services/contributor.service";
import {
    ContributorAccountDto,
    ContributorControllerService, SyncCommitmentDto,
    UserControllerService,
    UserDto,
    UserProfile
} from "../../../../../@services/gen";
import {AuthService} from "../../../../../@services/auth-service";
import {NgbAlert} from "@ng-bootstrap/ng-bootstrap";
import {flip} from "@popperjs/core";

@Component({
    selector: "app-contribution-menu",
    standalone: true,
    imports: [NgStyle, NgForOf, TranslatePipe, NgIf, NgbAlert, NgClass],
    templateUrl: "./contribution-menu.component.html",
    styleUrl: "./contribution-menu.component.scss",
})
export class ContributionMenuComponent implements OnInit {
    items: { title: string; imageUrl: string; route: string, accountType: string}[] = [];
    accountType: string = "FORCE_VOLUNTEERS";
    accountDto: ContributorAccountDto;
    isShowModule: boolean = true;
    isLoading: boolean = false;
    userDto: UserDto;
    userProfile: any;

    constructor(private router: Router,
                private cc: ContributorService,
                private as: AuthService,
                private us: UserControllerService,
                private cs: ContributorControllerService) {}

    ngOnInit(): void {
        if (this.cc.getContributorAccountFromLS()) {
            this.accountType = this.cc.getContributorAccountFromLS().accountType;
        }
        console.log(this.accountType);
        this.initMenu();
        this.checkEndService();
    }

    initMenu() {
        this.items = [
            {
                title: 'contribution.voluntary.title',
                imageUrl:
                    "https://images.unsplash.com/photo-1488998427799-e3362cec87c3?q=80&w=3540&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
                route: "contribution?type=VOLUNTARY",
                accountType: "VOLUNTARY",
            },
            {
                title: 'contribution.addMembers.title',
                imageUrl:
                    "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=3540&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
                route: "/contribution?type=TCA",
                accountType: "COMPULSORY",
            },
            {
                title: 'contribution.voluntary.title',
                imageUrl:
                    "https://images.unsplash.com/photo-1488998427799-e3362cec87c3?q=80&w=3540&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
                route: "contribution?type=VOLUNTARY",
                accountType: "FORCE_VOLUNTEERS",
            },
        ];
    }

    get itemsFilteredByAccountType() {
        return this.items.filter(item => item.accountType === this.accountType);
    }


    openPage(route) {
        this.router.navigateByUrl(route);
    }

    checkEndService() {
        this.userDto = this.as.getUser();
        this.us.getUserByUuidGet(this.userDto.uuid).subscribe(
            (res) => {
                this.userProfile = res.userProfile;
                // Check on ttp account
                if (this.userProfile.sendDate) {
                    const ttpAccount = new Date(this.userProfile.sendDate);
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    if (ttpAccount !== null && today > ttpAccount) {
                        this.isShowModule = false;
                    } else {
                        this.isShowModule = true;
                        this.checkAccess();
                    }
                } else {
                    this.checkAccess();
                }
            },
            (error) => {
                console.log(error);
            }
        );
    }

    checkAccess () {
        this.accountDto = this.cc.getContributorAccountFromLS()
        const isCurrentAccountStopped = this.accountDto.accountStatus === 'STOPPED';
        const isCurrentAccountCompulsory = this.accountDto.accountType === 'COMPULSORY';
        const isAccountNoExist = !this.accountDto;

        if (isCurrentAccountCompulsory && isCurrentAccountStopped) {
            this.isShowModule = false;
        } else if (isAccountNoExist) {
            this.isShowModule = true;
        }
    }
}

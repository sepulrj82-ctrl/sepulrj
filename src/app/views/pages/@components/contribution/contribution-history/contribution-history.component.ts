import {Component, Input, OnInit} from "@angular/core";
import {DecimalPipe, NgClass, NgForOf, NgIf, NgSwitch, NgSwitchCase} from "@angular/common";
import {TranslatePipe} from "@ngx-translate/core";
import {LangService} from "../../../../../@services/lang.service";
import {ContributorService} from "../../../../../@services/contributor.service";
import {Router} from "@angular/router";
import {ContributionHistory} from "../../../../../@services/gen/model/contributionHistory";
import {ReactiveFormsModule} from "@angular/forms";
import {CustomDatePipe} from "../../../@shared/custom-date-pipe/custom-date.pipe";
import {Contribution, ContributionControllerService, UserDto} from "../../../../../@services/gen";
import ContributionStatusEnum = Contribution.ContributionStatusEnum;

@Component({
    selector: "app-contribution-history",
    standalone: true,
    imports: [
        DecimalPipe,
        NgForOf,
        NgClass,
        NgIf,
        TranslatePipe,
        NgSwitchCase,
        ReactiveFormsModule,
        NgSwitch,
        CustomDatePipe,
    ],
    templateUrl: "./contribution-history.component.html",
    styleUrl: "./contribution-history.component.scss",
})
export class ContributionHistoryComponent implements OnInit {
    @Input() pageDisplay;
    @Input() contributionList;
    userDto: UserDto;

    constructor(
        private rt: Router,
        private cc: ContributionControllerService,
        private cs: ContributorService,
        public langService: LangService) {
    }

    ngOnInit(): void {
        if (this.cs.getContributorAccountFromLS()) {
            this.getContributionList();
        }
    }

    getContributionList() {
        if (this.pageDisplay.type === Contribution.ContributionTypeEnum.Voluntary) {
            this.pageDisplay.type = Contribution.ContributionTypeEnum.Voluntary;
        } else {
            this.pageDisplay.type = Contribution.ContributionTypeEnum.Tca;
        }

        if (this.cs.getContributorAccountFromLS().id) {
            this.cc.getContributionByTypeGet(
                this.cs.getContributorAccountFromLS().id,
                this.pageDisplay.type)
                .subscribe((res) => {
                    this.contributionList = res;
                });
        } else {
            console.log('CL',this.contributionList);
        }

    }

    getLatestHistory(histories?: ContributionHistory[]): ContributionHistory | undefined {
        return histories && histories.length
            ? histories.reduce((latest, current) =>
                new Date(current.creationTime) > new Date(latest.creationTime)
                    ? current
                    : latest,
            )
            : undefined;
    }

    getDisplayContributionStatus(item: any) {
        switch (item.contributionStatus) {
            case "DRAFTED":
                return "contribution.listing.status.draft";
            case "REJECTED":
                return "contribution.listing.status.fail";
            case "SUCCESS":
                return "contribution.listing.status.success";
            case "SUBMITTED":
                return "contribution.listing.status.pending";
            default:
                return "contribution.listing.status.pending";
        }
    }

    getContributionBadgeClass(item: any): string {
        switch (item.contributionStatus) {
            case "DRAFTED":
                return "mw-color-info";
            case "REJECTED":
                return "mw-color-danger";
            case "SUCCESS":
                return "mw-color-success";
            case "SUBMITTED":
                return "bg-warning text-white";
            default:
                return "bg-warning text-white";
        }

    }

    viewDetail(selectedItem: Contribution) {
        if (selectedItem.contributionStatus === ContributionStatusEnum.Drafted) {
            this.rt.navigateByUrl("/contribution/start?type=" + this.pageDisplay.type + '&uuid=' + selectedItem.uuid);
        } else {
            this.rt.navigateByUrl("/contribution/summary?type=" + this.pageDisplay.type + '&uuid=' + selectedItem.uuid);
        }
    }


}

import {Component, Input, OnChanges, SimpleChanges} from "@angular/core";
import {NgForOf, NgIf, TitleCasePipe, UpperCasePipe} from "@angular/common";
import {ContributorControllerService, SyncPreEligibilityDto} from "../../../../../../../@services/gen";
import {SpinnerComponent} from "../../../../../@shared/spinner/spinner.component";
import {Observable} from "rxjs";
import {TranslatePipe} from "@ngx-translate/core";

type PreEligibilityCategory = "inService" | "endService" | "hybrid";

interface PreEligibilityItemVm {
    allowed: boolean;
    withdrawalType: string;
    reasons: string[];
}

interface PreEligibilityCardVm {
    title: string;
    loading: boolean;
    error: boolean;
    items: PreEligibilityItemVm[];
}

@Component({
    selector: "app-contributor-pre-eligibility-tab",
    standalone: true,
    imports: [NgIf, NgForOf, TitleCasePipe, SpinnerComponent, UpperCasePipe, TranslatePipe],
    templateUrl: "./contributor-pre-eligibility-tab.component.html",
    styleUrl: "./contributor-pre-eligibility-tab.component.scss",
})
export class ContributorPreEligibilityTabComponent implements OnChanges {
    @Input() accountUuid: string | null = null;

    cards: Record<PreEligibilityCategory, PreEligibilityCardVm> = {
        inService: {title: "lcms.preEligibility.inService", loading: false, error: false, items: []},
        endService: {title: "lcms.preEligibility.endService", loading: false, error: false, items: []},
        hybrid: {title: "lcms.preEligibility.hybrid", loading: false, error: false, items: []},
    };

    constructor(private contributorControllerService: ContributorControllerService) {
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes["accountUuid"]?.currentValue) {
            this.loadAll();
        }
    }

    trackByWithdrawalType(_: number, item: PreEligibilityItemVm): string {
        return item.withdrawalType;
    }

    private loadAll(): void {
        const accountUuid = this.accountUuid;
        if (!accountUuid) {
            return;
        }

        this.loadCategory("inService", () =>
            this.contributorControllerService.syncInServicePreEligibilityGet(accountUuid),
        );
        this.loadCategory("endService", () =>
            this.contributorControllerService.syncEndServicePreEligibilityGet(accountUuid),
        );
        this.loadCategory("hybrid", () =>
            this.contributorControllerService.syncHybridServicePreEligibilityGet(accountUuid),
        );
    }

    private loadCategory(
        key: PreEligibilityCategory,
        call: () => Observable<Array<SyncPreEligibilityDto>>,
    ): void {
        const card = this.cards[key];
        card.loading = true;
        card.error = false;
        card.items = [];

        call().subscribe({
            next: (res) => {
                card.items = (res ?? []).map(this.toItemVm);
                card.loading = false;
            },
            error: () => {
                card.error = true;
                card.loading = false;
            },
        });
    }

    private toItemVm(dto: SyncPreEligibilityDto): PreEligibilityItemVm {
        return {
            allowed: Boolean(dto.allowed),
            withdrawalType: dto.withdrawalType ?? "-",
            reasons: (dto.reasons ?? []).filter((r): r is string => typeof r === "string" && r.trim().length > 0),
        };
    }
}

import { Component, OnInit } from "@angular/core";
import { NgForOf, NgIf, NgStyle } from "@angular/common";
import { ActivatedRoute, Route, Router } from "@angular/router";
import { forkJoin } from "rxjs";
import {
  ContributorControllerService,
  EligibilityCodeDto,
  SyncPreEligibilityDto,
  WithdrawalController2Service,
  WithdrawalHistory,
  Withdrawal,
} from "../../../../../@services/gen";
import { ContributorService } from "../../../../../@services/contributor.service";
import EwithdrawalTypeEnum = WithdrawalHistory.EwithdrawalTypeEnum;
import { NgbAlert, NgbModal } from "@ng-bootstrap/ng-bootstrap";
import { SpinnerComponent } from "../../../@shared/spinner/spinner.component";
import { TranslatePipe } from "@ngx-translate/core";

@Component({
  selector: "app-withdrawal-menu",
  standalone: true,
  imports: [NgStyle, NgForOf, NgIf, SpinnerComponent, NgbAlert, TranslatePipe],
  templateUrl: "./withdrawal-menu.component.html",
  styleUrl: "./withdrawal-menu.component.scss",
})
export class WithdrawalMenuComponent implements OnInit {
  items: { title: string; imageUrl: string; route: string; code: any }[] = [];

  preEligibilityDto: SyncPreEligibilityDto[];
  eligibilityDto: SyncPreEligibilityDto[];
  codeList: EligibilityCodeDto[] = [];
  ineligibleCodes;
  withdrawalList: Array<Withdrawal> = [];
  isLoading = false;
  accountUuid: string;

  constructor(
    private router: Router,
    private contributorControllerService: ContributorControllerService,
    private cs: ContributorService,
    private cc: ContributorControllerService,
    private withdrawalControllerService: WithdrawalController2Service,
    private modalService: NgbModal,
  ) {}

  ngOnInit(): void {
    this.isLoading = true;
    this.accountUuid = this.cs.getContributorAccountFromLS().accountUuid;
    this.checkWithdrawalEligibility();
    this.getWithdrawal();
  }

  initItem() {
    this.items = [
      {
        title: "Haji",
        imageUrl:
          "https://images.unsplash.com/photo-1592326871020-04f58c1a52f3?q=80&w=3277&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
        route: "/withdrawal2?type=HAJJ",
        code: EwithdrawalTypeEnum.Hajj,
      },
      {
        title: "Pendidikan",
        imageUrl:
          "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?q=80&w=3540&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
        route: "/withdrawal2?type=EDUCATION",
        code: EwithdrawalTypeEnum.Education,
      },
      {
        title: "Perumahan",
        imageUrl:
          "https://images.unsplash.com/photo-1513880989635-6eb491ce7f5b?q=80&w=3474&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
        route: "/withdrawal2?type=HOUSING",
        code: EwithdrawalTypeEnum.Housing,
      },
      {
        title: "Sukarela",
        imageUrl:
          "https://images.unsplash.com/photo-1488998427799-e3362cec87c3?q=80&w=3540&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
        route: "/withdrawal2?type=VOLUNTARY",
        code: EwithdrawalTypeEnum.Voluntary,
      },
      {
        title: "50 Tahun",
        imageUrl:
          "https://images.unsplash.com/photo-1453928582365-b6ad33cbcf64?q=80&w=3546&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
        route: "/withdrawal2?type=FIFTY_YEAR",
        code: EwithdrawalTypeEnum.FiftyYear,
      },
      // {
      //   title: "PROGRAM",
      //   imageUrl:
      //     "https://images.unsplash.com/photo-1472653431158-6364773b2a56?q=80&w=2740&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
      //   route: "/withdrawal2?type=PROGRAM",
      //   code: EwithdrawalTypeEnum.Program,
      // },
      {
        title: "Tamat Perkhidmatan",
        imageUrl:
          "https://images.unsplash.com/photo-1512314889357-e157c22f938d?q=80&w=3542&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
        route: "/withdrawal2?type=EOS",
        code: EwithdrawalTypeEnum.Eos,
      },
      {
        title: "Hilang Upaya",
        imageUrl:
          "https://images.unsplash.com/photo-1606575333637-f3aefbbc1099?q=80&w=3474&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
        route: "/withdrawal2?type=DISABILITY",
        code: EwithdrawalTypeEnum.Disability,
      },
      {
        title: "Dormant",
        imageUrl:
          "https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=3540&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
        route: "/withdrawal2?type=DORMANT",
        code: EwithdrawalTypeEnum.Dormant,
      },
    ];
  }

  openPage(route) {
    this.router.navigateByUrl(route);
  }

  checkWithdrawalEligibility() {
    const accountUuid = this.cs.getContributorAccountFromLS().accountUuid;
    forkJoin({
      inService: this.cc.syncInServicePreEligibilityGet(accountUuid),
      hybrid: this.cc.syncHybridServicePreEligibilityGet(accountUuid),
      endService: this.cc.syncEndServicePreEligibilityGet(accountUuid),
    }).subscribe(
      ({ inService, hybrid, endService }) => {
        const combined = [...inService, ...hybrid, ...endService];

        // Get all ineligible types (allowed === false)
        this.preEligibilityDto = combined.filter((x) => x.allowed === false);

        // Collect codes of ineligible types
        this.ineligibleCodes = this.preEligibilityDto.map(
          (x) => x.withdrawalType,
        );

        this.eligibilityDto = combined.filter((x) => x.allowed === true);

        this.initItem();
      },
      (error) => {
        this.items = [];
        console.error("Eligibility check failed", error);
      },
    );
  }

  hasWithdrawalForType(type: string): boolean {
    // Adjust if your types are enums or objects
    return !!this.withdrawalList?.find((w) => w.withdrawalType === type);
  }

  get filteredItems() {
    return this.items.filter((item) => {
      // Always show item if it already has a withdrawal
      if (
        this.eligibilityDto
          .filter((x) => x.allowed === true)
          .map((x) => x.withdrawalType)
          .includes(item.code)
      ) {
        return true;
      }

      if (this.hasWithdrawalForType(item.code)) return true;
      // Otherwise, only show if not in ineligible codes
      return false;
    });
  }

  getWithdrawal() {
    this.isLoading = true;
    this.withdrawalControllerService
      .getWithdrawalListGet(
        this.cs.getContributorAccountFromLS().id,
        "body",
        false,
        // bypass the literal-type check
        { httpHeaderAccept: "application/json" as any },
      )
      .subscribe(
        (res) => {
          this.withdrawalList = res;

          this.isLoading = false;
        },
        (error) => {
          this.items = [];
          this.isLoading = false;
        },
      );
  }
}

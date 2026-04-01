import { Component, Input, OnInit } from "@angular/core";
import {
  NgClass,
  NgForOf,
  NgIf,
  NgSwitch,
  NgSwitchCase,
  TitleCasePipe,
  UpperCasePipe,
} from "@angular/common";
import { TranslatePipe } from "@ngx-translate/core";
import {
  ContributorControllerService,
  EligibilityCodeDto,
} from "../../../../../@services/gen";
import { Router } from "@angular/router";
import { SpinnerComponent } from "../../../@shared/spinner/spinner.component";
import { LangService } from "../../../../../@services/lang.service";

@Component({
  selector: "app-pre-eligibility",
  standalone: true,
  imports: [
    NgClass,
    NgForOf,
    NgIf,
    UpperCasePipe,
    TranslatePipe,
    TitleCasePipe,
    SpinnerComponent,
    NgSwitch,
    NgSwitchCase,
  ],
  templateUrl: "./pre-eligibility.component.html",
  styleUrl: "./pre-eligibility.component.scss",
})
export class PreEligibilityComponent implements OnInit {
  @Input() eligibilityList;
  activeItem: number | null = null;
  codeList: EligibilityCodeDto[] = [];

  constructor(
    private router: Router,
    protected langService: LangService,
    private contributorControllerService: ContributorControllerService,
  ) {
    this.getErrorCodeList();
  }

  ngOnInit(): void {}

  navToWithdrawal(withdrawalType: string) {
    console.log("withdrawal2?type=" + withdrawalType);
    return this.router.navigateByUrl("withdrawal2?type=" + withdrawalType);
  }

  getErrorCodeList() {
    this.contributorControllerService
      .syncPreEligibilityCodeGet()
      .subscribe((res) => {
        this.codeList = res;
      });
  }
}

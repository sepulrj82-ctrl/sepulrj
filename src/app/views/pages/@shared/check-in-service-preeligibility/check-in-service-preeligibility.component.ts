import { Component, EventEmitter, Input, input, Output } from "@angular/core";
import {
  ContributorControllerService,
  EligibilityCodeDto,
  SyncPreEligibilityDto,
} from "../../../../@services/gen";
import { Router } from "@angular/router";
import { ContributorService } from "../../../../@services/contributor.service";
import { NgForOf, NgIf } from "@angular/common";
import { LangService } from "../../../../@services/lang.service";

@Component({
  selector: "app-check-in-service-preeligibility",
  standalone: true,
  imports: [NgIf, NgForOf],
  templateUrl: "./check-in-service-preeligibility.component.html",
  styleUrl: "./check-in-service-preeligibility.component.scss",
})
export class CheckInServicePreeligibilityComponent {
  @Input() type;
  @Output() isValidChange = new EventEmitter<boolean>();

  isValid = false;
  data: SyncPreEligibilityDto[];
  codeList: EligibilityCodeDto[] = [];

  constructor(
    private cc: ContributorControllerService,
    private router: Router,
    private cs: ContributorService,
    private lang: LangService,
  ) {
    this.getErrorCodeList();
    this.getInServices();
  }

  getInServices() {
    this.cc
      .syncInServicePreEligibilityGet(
        this.cs.getContributorAccountFromLS().accountUuid,
      )
      .subscribe(
        (res1) => {
          this.cc
            .syncHybridServicePreEligibilityGet(
              this.cs.getContributorAccountFromLS().accountUuid,
            )
            .subscribe(
              (res2) => {
                let res = [
                  ...res1.filter((x) => x.withdrawalType == this.type),
                  ...res2.filter((x) => x.withdrawalType == this.type),
                ];

                this.data = res;

                console.log(this.data);

                const newIsValid =
                  this.data.length > 0 && this.data[0].reasons.length === 0;
                if (newIsValid !== this.isValid) {
                  this.isValid = newIsValid;
                  // Emit the updated value so the parent can pick it up
                  this.isValidChange.emit(this.isValid);
                }
              },
              (error) => {},
            );
        },
        (error) => {},
      );
  }

  getErrorCodeList() {
    this.cc.syncPreEligibilityCodeGet().subscribe((res) => {
      this.codeList = res;
    });
  }

  getCodeDesc(code) {
    console.log(code);
    if (code) {
      let errorStr = this.lang.getLcmsErrorMessage(
        "eligibility." + this.codeList.find((x) => x.code === code)?.code,
      );

      if (!errorStr) {
        return this.codeList.find((x) => x.code === code)?.description;
      } else {
        return errorStr;
      }
    } else {
      return "";
    }
  }
}

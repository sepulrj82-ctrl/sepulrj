import { Component, OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe, DecimalPipe, NgClass, NgForOf, NgIf } from "@angular/common";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { TranslatePipe } from "@ngx-translate/core";
import { BtnSpinnerComponent } from "../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../@shared/card/card-content/card-content.component";
import {NgbAlert, NgbDropdownModule} from "@ng-bootstrap/ng-bootstrap";
import { CardHeaderComponent } from "../../../@shared/card/card-header/card-header.component";
import {
  ContributorAccountDto,
  ContributorControllerService,
  SyncUnitTrustDto,
  UnitTrustControllerService,
  UserDto,
} from "../../../../../@services/gen";
import { AuthService } from "../../../../../@services/auth-service";
import { LocalStorageService } from "../../../../../@services/local-storage.service";
import { SpinnerComponent } from "../../../@shared/spinner/spinner.component";

@Component({
  selector: "app-unit-trust-list",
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
        CardHeaderComponent,
        NgbDropdownModule,
        NgIf,
        DatePipe,
        DecimalPipe,
        SpinnerComponent,
        NgbAlert,
    ],
  templateUrl: "./unit-trust-list.component.html",
  styleUrl: "./unit-trust-list.component.scss",
})
export class UnitTrustListComponent implements OnInit {
  isLoading: boolean = false;
  unitTrust: SyncUnitTrustDto[];
  contributorAccount: ContributorAccountDto;
  user: UserDto;
  accountNo: string;

  constructor(
    private router: Router,
    private as: AuthService,
    private ls: LocalStorageService,
    private cs: ContributorControllerService,
    private uts: UnitTrustControllerService,
  ) {}

  ngOnInit() {
    this.user = this.as.getUser();
    this.accountNo = this.ls.getItem("accountNo");
    this.getContributorAccount();
  }

  getContributorAccount() {
    this.isLoading = true;
    this.cs.getContributorAccountGet(null, this.accountNo).subscribe(
      (res) => {
        this.contributorAccount = res;
        this.getUnitTrust();
        this.isLoading = false;
      },
      (error) => {
        this.isLoading = false;
      },
    );
  }

  getUnitTrust() {
    this.isLoading = true;

    this.uts
      .syncUnitTrustGet(
        this.contributorAccount?.contributorUuid,
      )
      .subscribe(
        (res) => {
          this.unitTrust = res;
          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
        },
      );
  }

  getPriceTotal(item: SyncUnitTrustDto) {
    return item ? item?.nav * item?.units : 0;
  }
}

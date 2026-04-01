import { Component, OnInit, ViewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { SpinnerComponent } from "../../../../@shared/spinner/spinner.component";
import {
  BankCode,
  ContributorAccountDto,
  ContributorControllerService,
  UserControllerService,
} from "../../../../../../@services/gen";
import { AuthService } from "../../../../../../@services/auth-service";
import { TranslatePipe } from "@ngx-translate/core";
import { OtpComponent } from "../../../../@shared/otp/otp.component";
import { DatePipe, TitleCasePipe, UpperCasePipe } from "@angular/common";
import { LocalStorageService } from "../../../../../../@services/local-storage.service";
import { LangService } from "../../../../../../@services/lang.service";

@Component({
  selector: "app-account-info",
  standalone: true,
  imports: [
    FormsModule,
    SpinnerComponent,
    TranslatePipe,
    OtpComponent,
    DatePipe,
    UpperCasePipe,
    TitleCasePipe,
  ],
  templateUrl: "./account-info.component.html",
  styleUrl: "./account-info.component.scss",
})
export class AccountInfoComponent implements OnInit {
  contributorAccount: ContributorAccountDto;
  action: String = "view";
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  banks: BankCode[];

  @ViewChild(OtpComponent) otpModal: OtpComponent;

  constructor(
    private authService: AuthService,
    private userControllerService: UserControllerService,
    private contributorControllerService: ContributorControllerService,
    private ls: LocalStorageService,
    private langService: LangService,
  ) {}

  ngOnInit(): void {
    this.isLoading = true;
    this.getContributorAccount();
  }

  getContributorAccount() {
    this.contributorControllerService
      .getContributorAccountGet(null, this.ls.getItem("accountNo"))
      .subscribe(
        (res) => {
          this.contributorAccount = res;
          this.isLoading = false;
        },
        (error) => {
          console.log(error);
        },
      );
  }

  onView(): void {
    this.action = "view";
  }

  onEdit(): void {
    this.action = "edit";
  }

  getFormattedDuration(totalDays: number): string {
    const years = Math.floor(totalDays / 365);
    const months = Math.floor((totalDays % 365) / 30);
    const days = (totalDays % 365) % 30;

    let result = "";

    if (this.langService.currentLocale !== "Malay") {
      if (years > 0) result += `${years} year${years > 1 ? "s" : ""} `;
      if (months > 0) result += `${months} month${months > 1 ? "s" : ""} `;
      if (days > 0) result += `${days} day${days > 1 ? "s" : ""}`;
    } else {
      if (years > 0) result += `${years} tahun `;
      if (months > 0) result += `${months} bulan `;
      if (days > 0) result += `${days} hari`;
    }

    return result.trim();
  }

  getYearsMonths(totalMonths: number): string {
    const years = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;
    return `${years} tahun ${months} bulan`;
  }
}

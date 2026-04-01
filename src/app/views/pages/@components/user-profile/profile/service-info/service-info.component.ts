import { Component, OnInit, ViewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { SpinnerComponent } from "../../../../@shared/spinner/spinner.component";
import {
  BankCode,
  CommonControllerService,
  ContributorControllerService,
  ProfileCompletionTaskDto,
  SyncContributorServiceDto,
  UserControllerService,
  UserDto,
} from "../../../../../../@services/gen";
import { AuthService } from "../../../../../../@services/auth-service";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { TranslatePipe } from "@ngx-translate/core";
import { OtpComponent } from "../../../../@shared/otp/otp.component";
import { DatePipe, UpperCasePipe } from "@angular/common";
import NewPensionStatusEnum = ProfileCompletionTaskDto.NewPensionStatusEnum;

@Component({
  selector: "app-service-info",
  standalone: true,
  imports: [
    FormsModule,
    SpinnerComponent,
    TranslatePipe,
    OtpComponent,
    DatePipe,
    UpperCasePipe,
  ],
  templateUrl: "./service-info.component.html",
  styleUrl: "./service-info.component.scss",
})
export class ServiceInfoComponent implements OnInit {
  userDto: UserDto;
  action: String = "view";
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  banks: BankCode[];
  @ViewChild(OtpComponent) otpModal: OtpComponent;
  service: SyncContributorServiceDto;

  constructor(
    private authService: AuthService,
    private userControllerService: UserControllerService,
    private commonControllerService: CommonControllerService,
    private contributorControllerService: ContributorControllerService,
    private sweetAlertService: SweetAlertService,
  ) {
    this.getBankCodes();
  }

  ngOnInit(): void {
    this.isLoading = true;
    this.userDto = this.authService.getUser();
    this.getUserProfile();
  }

  getUserProfile() {
    this.userControllerService.getUserByUuidGet(this.userDto?.uuid).subscribe(
      (res) => {
        this.userDto = res;
        // this.getService();
        this.isLoading = false;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  getService() {
    this.contributorControllerService
      .syncContributorServiceCommandGet(this.userDto?.userProfile?.suuid)
      .subscribe((res) => {
        this.service = res;
      });
  }

  onView(): void {
    this.action = "view";
  }

  onEdit(): void {
    this.action = "edit";
  }

  getBankCodes() {
    this.commonControllerService.getBanksGet().subscribe(
      (res) => {
        this.banks = res;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  getServiceDuration(start: string, end: string): string {
    const startDate = new Date(start);
    const endDate = new Date(end);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return "Tarikh tidak sah";
    }

    let years = endDate.getFullYear() - startDate.getFullYear();
    let months = endDate.getMonth() - startDate.getMonth();

    if (months < 0) {
      years--;
      months += 12;
    }

    return `${years} tahun ${months} bulan`;
  }

  getNewPensionStatus(newPensionStatus: NewPensionStatusEnum) {
    switch (newPensionStatus) {
      case "UNKNOWN":
        return "common.unknown";
      case "PENSIONED":
        return "common.yes";
      case "NOT_PENSIONED":
        return "common.no";
    }
  }
}

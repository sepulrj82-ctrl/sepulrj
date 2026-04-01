import {Component, OnInit, ViewChild} from "@angular/core";
import {FormBuilder, FormsModule, NgForm} from "@angular/forms";
import {NgClass, NgForOf, NgIf, UpperCasePipe} from "@angular/common";
import {SpinnerComponent} from "../../../../@shared/spinner/spinner.component";
import {
  BankCode,
  CommonControllerService,
  UpsertUserProfileCommand,
  UserControllerService,
  UserDto,
  UserProfileDto,
} from "../../../../../../@services/gen";
import {AuthService} from "../../../../../../@services/auth-service";
import {SweetAlertService} from "../../../../../../@services/sweet-alert.service";
import {TranslatePipe} from "@ngx-translate/core";
import {OtpComponent} from "../../../../@shared/otp/otp.component";
import Swal from "sweetalert2";
import {LangService} from "../../../../../../@services/lang.service";
import {BtnProcessComponent} from "../../../../@shared/btn-process/btn-process.component";

@Component({
  selector: "app-bank-info",
  standalone: true,
  imports: [
    FormsModule,
    NgIf,
    SpinnerComponent,
    NgClass,
    TranslatePipe,
    OtpComponent,
    UpperCasePipe,
    NgForOf,
    BtnProcessComponent,
  ],
  templateUrl: "./bank-info.component.html",
  styleUrl: "./bank-info.component.scss",
})
export class BankInfoComponent implements OnInit {
  userDto: UserDto;
  action: String = "view";
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  banks: BankCode[] = [];
  bankById = new Map<string, BankCode>();
  banksLoading: boolean = false;
  banksLoadError?: any;
  bankDesc: string = "-";
  bankIDTypes: any[] = [
    { value: "", label: "userProfile.bankInfo.detail.idTypeDefault" },
    { value: "NRIC", label: "userProfile.bankInfo.detail.idType1" },
    { value: "MILITARY_NO", label: "userProfile.bankInfo.detail.idType2" },
  ];
  methods: any[] = [];
  bankIdList = [];

  @ViewChild(OtpComponent) otpModal: OtpComponent;

  constructor(
    private authService: AuthService,
    private userControllerService: UserControllerService,
    private fb: FormBuilder,
    private commonControllerService: CommonControllerService,
    private sweetAlertService: SweetAlertService,
    private langService: LangService,
  ) {
    this.getBankCodes();
  }

  ngOnInit(): void {
    this.isLoading = true;
    this.userDto = this.authService.getUser();
    this.getUserProfile();
  }

  getUserProfile() {
    this.userControllerService.getUserByUuidGet(this.userDto.uuid).subscribe(
      (res) => {
        this.userDto = res;
        this.userDto.userProfile.bankAccountName =
          this.userDto?.userProfile?.fullName;

        this.refreshBankDesc();

        this.getBankIdList();

        this.isLoading = false;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  prepare(): UpsertUserProfileCommand {
    let _model: UserProfileDto = {
      ...this.userDto.userProfile,
    } as UserProfileDto;

    if (_model.bankId) {
      const bankCode = this.getBankById(_model.bankId);
      _model.bankName = bankCode?.description;
      _model.bankCode = bankCode?.code;
      _model.bankId = bankCode?.id;
      _model.paymentMethod = "EFT";
    }

    return { dto: _model, userUuid: this.userDto.uuid };
  }

  onView(): void {
    this.getUserProfile();
    this.action = "view";
  }

  onEdit(): void {
    this.action = "edit";
  }

  onSubmit(form: NgForm) {
    if (this.userDto.userProfile.isEmailVerified) {
      this.methods.push("EMAIL");
    }
    if (this.userDto.userProfile.isPhoneVerified) {
      this.methods.push("SMS");
    }

    if (this.isSubmitting) {
      return;
    }

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      this.isSubmitting = false;
      this.errorMessage("C000", true);
      return;
    }

    this.sweetAlertService.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;
        this.openOtpModal();
      } else {
        this.isSubmitting = false;
      }
    });
  }

  getBankCodes() {
    this.banksLoading = true;
    this.banksLoadError = undefined;
    this.commonControllerService.getBanksGet().subscribe(
      (res) => {
        this.banks = res ?? [];
        this.populateBankMap();
        this.refreshBankDesc();
        this.banksLoading = false;
      },
      (error) => {
        console.log(error);
        this.banks = [];
        this.populateBankMap();
        this.refreshBankDesc();
        this.banksLoadError = error;
        this.banksLoading = false;
      },
    );
  }

  private populateBankMap(): void {
    this.bankById = new Map(
        (this.banks ?? []).map((b) => ["" + b.id, b]),
    );
  }

  private refreshBankDesc(): void {
    const bankId = this.userDto?.userProfile?.bankId;
    const bank = this.bankById.get(""+bankId);
    this.bankDesc = bank?.description ?? "-";
  }

  getBankById(id: number): BankCode | undefined {
    return this.bankById.get("" + id);
  }

  openOtpModal() {
    this.otpModal.open();
  }

  handleOtp(otpResult: boolean) {
    this.isSubmitting = false;

    if (otpResult) {
      const _command = this.prepare();
      this.userControllerService.upsertUserProfilePost(_command).subscribe(
        (res) => {
          this.userDto = {
            ...this.userDto,
            userProfile: {
              ...res,
            },
          };
          this.isSubmitting = false;
          this.sweetAlertService.successMessage("update");
          this.onView();
        },
        (error) => {
          this.isSubmitting = false;
          this.sweetAlertService.errorMessage("update", error?.error?.message);
        },
      );
      this.resetMethodOptions();
    }
  }

  handleOtpCancel() {
    this.isSubmitting = false;
    this.resetMethodOptions();
  }

  resetMethodOptions() {
    this.methods = [];
  }

  onBankChange() {
    const selectedBank = this.getBankById(this.userDto.userProfile.bankId);

    if (selectedBank) {
      this.userDto.userProfile.bankCode = selectedBank.code;
      this.userDto.userProfile.bankName = selectedBank.description;
    } else {
      this.userDto.userProfile.bankCode = "";
      this.userDto.userProfile.bankName = "";
    }

    this.refreshBankDesc();
  }

  onBankIdTypeChange() {
    const selectedIdType = this.userDto.userProfile.bankIdType;
    // if (selectedIdType == "NRIC") {
    //   this.userDto.userProfile.bankIdNo = this.userDto.userProfile.icNo;
    // } else if (selectedIdType == "MILITARY_NO") {
    //   this.userDto.userProfile.bankIdNo = this.userDto.userProfile.militaryNo;
    // } else {
    //   this.userDto.userProfile.bankIdNo = "";
    // }

    this.userDto.userProfile.bankIdNo = null;

    this.getBankIdList();
  }

  errorMessage(errorCode, isModal?) {
    const errorMessage = this.langService.getBackendErrorMessage(errorCode);

    if (isModal) {
      Swal.fire(
        this.langService.getBackendErrorMessage("error"),
        errorMessage,
        "error",
      );
    }

    return errorMessage;
  }

  getBankIdList() {
    this.bankIdList = [];

    if (this.userDto?.userProfile?.bankIdType == "NRIC") {
      this.bankIdList.push(this.userDto?.userProfile?.icNo);
    } else if (this.userDto?.userProfile?.bankIdType == "MILITARY_NO") {
      let militaryNo = this.userDto?.userProfile?.militaryNo;
      this.bankIdList.push("T " + militaryNo);
      this.bankIdList.push("T" + militaryNo);
      this.bankIdList.push("N/" + militaryNo);
      this.bankIdList.push(militaryNo);
    }
  }
}

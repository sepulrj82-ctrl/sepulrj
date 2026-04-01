import {
  Component,
  EventEmitter,
  Input,
  input,
  OnInit,
  Output,
  ViewChild,
} from "@angular/core";
import { FormatAddressPipe } from "../../../../../../core/pipe/format-address.pipe";
import {
  BankCode,
  CommonControllerService,
  ContributorAccountDto,
  UpsertUserCommand,
  User,
  UserControllerService,
  UserDto,
} from "../../../../../../@services/gen";
import { FormsModule, NgForm, ReactiveFormsModule } from "@angular/forms";
import {
  DatePipe,
  NgClass,
  NgForOf,
  NgIf,
  UpperCasePipe,
} from "@angular/common";
import { TranslatePipe } from "@ngx-translate/core";
import Swal from "sweetalert2";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { LangService } from "../../../../../../@services/lang.service";
import { ContributorService } from "../../../../../../@services/contributor.service";

@Component({
  selector: "app-withdrawal-profile",
  standalone: true,
  imports: [
    FormatAddressPipe,
    FormsModule,
    ReactiveFormsModule,
    NgClass,
    TranslatePipe,
    NgIf,
    NgForOf,
    DatePipe,
    UpperCasePipe,
  ],
  templateUrl: "./withdrawal-profile.component.html",
  styleUrl: "./withdrawal-profile.component.scss",
})
export class WithdrawalProfileComponent implements OnInit {
  @Input() userDto: UserDto;
  banks: BankCode[];
  bankIDTypes: any[] = [
    { value: "", label: "userProfile.bankInfo.detail.idTypeDefault" },
    { value: "NRIC", label: "userProfile.bankInfo.detail.idType1" },
    { value: "MILITARY_NO", label: "userProfile.bankInfo.detail.idType2" },
  ];

  isGetProfile = false;

  constructor(
    private commonControllerService: CommonControllerService,
    private sweetAlertService: SweetAlertService,
    private langService: LangService,
    private userControllerService: UserControllerService,
    private cs: ContributorService,
  ) {
    this.getBankCodes();
  }

  @ViewChild("profileForm") profileForm!: NgForm;
  @Output() formSuccess = new EventEmitter<UserDto>();
  @Output() formFailed = new EventEmitter<void>();

  contributorAccount: ContributorAccountDto;

  ngOnInit() {
    if (!this.userDto?.userProfile?.bankAccountName) {
      if (this.userDto?.userProfile?.fullName) {
        this.userDto.userProfile.bankAccountName =
          this.userDto?.userProfile?.fullName;
      }
    }

    if (!this.userDto?.userProfile) {
      this.isGetProfile = true;
    }

    this.contributorAccount = this.cs.getContributorAccountFromLS();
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

  onBankChange() {
    const selectedBank = this.banks.find(
      (bank) => bank.id == this.userDto.userProfile.bankId,
    );

    if (selectedBank) {
      this.userDto.userProfile.bankCode = selectedBank.code;
    } else {
      this.userDto.userProfile.bankCode = "";
    }
  }

  onBankIdTypeChange() {
    const selectedIdType = this.userDto.userProfile.bankIdType;
    if (selectedIdType == "NRIC") {
      this.userDto.userProfile.bankIdNo = this.userDto.userProfile.icNo;
    } else if (selectedIdType == "MILITARY_NO") {
      this.userDto.userProfile.bankIdNo = this.userDto.userProfile.militaryNo;
    } else {
      this.userDto.userProfile.bankIdNo = "";
    }
  }

  getBankById(id): BankCode {
    return this.banks?.find((s) => s.id == id); // Loose comparison
  }

  prepare(): UpsertUserCommand {
    let _model: User = { ...this.userDto } as User;

    _model.otpExpiry = null;

    if (_model.userProfile.bankId) {
      _model.userProfile.bankName = this.getBankById(
        _model.userProfile.bankId,
      )?.description;
    }

    return { appUser: _model };
  }

  onSubmit() {
    if (!this.isGetProfile) {
      this.formFailed.emit();
      return;
    }

    if (!this.profileForm.valid) {
      this.profileForm.form.markAllAsTouched();
      this.formFailed.emit();
      this.errorMessage("C000", true);
      return;
    }

    const _command = this.prepare();
    this.userControllerService.upsertUserPost(_command).subscribe(
      (res) => {
        this.userDto = res;
        this.formSuccess.emit(res);
      },
      (error) => {
        this.sweetAlertService.errorMessage("update", error?.error?.message);
        this.formFailed.emit();
      },
    );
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
}

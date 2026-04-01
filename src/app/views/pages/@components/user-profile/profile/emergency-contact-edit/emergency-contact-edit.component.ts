import { Component, OnInit, ViewChild } from "@angular/core";
import {
  CommonControllerService,
  CountryCode,
  StateCode,
  UpsertUserCommand,
  User,
  UserControllerService,
  UserDto,
} from "../../../../../../@services/gen";
import { AuthService } from "../../../../../../@services/auth-service";
import { FormBuilder, FormsModule, NgForm } from "@angular/forms";
import { BtnSpinnerComponent } from "../../../../@shared/btn-spinner/btn-spinner.component";
import { NgClass, NgForOf, NgIf, UpperCasePipe } from "@angular/common";
import { SpinnerComponent } from "../../../../@shared/spinner/spinner.component";
import { SweetAlertService } from "../../../../../../@services/sweet-alert.service";
import { TranslatePipe } from "@ngx-translate/core";
import { OtpComponent } from "../../../../@shared/otp/otp.component";
import { salutationModel } from "../../../../../../@models/salutation.model";
import Swal from "sweetalert2";
import { LangService } from "../../../../../../@services/lang.service";
import { AddressComponent } from "../../../../@shared/address/address.component";
import { AddressEmergencyContact1Component } from "../../../../@shared/addressEmergencyContact1/addressEmergencyContact1.component";
import { AddressEmergencyContact2Component } from "../../../../@shared/addressEmergencyContact2/addressEmergencyContact2.component";
import {BtnProcessComponent} from "../../../../@shared/btn-process/btn-process.component";
import {CardContentComponent} from "../../../../@shared/card/card-content/card-content.component";

@Component({
  selector: "app-emergency-contact-edit",
  standalone: true,
    imports: [
        BtnSpinnerComponent,
        FormsModule,
        NgIf,
        SpinnerComponent,
        NgClass,
        NgForOf,
        TranslatePipe,
        OtpComponent,
        UpperCasePipe,
        AddressComponent,
        AddressEmergencyContact1Component,
        AddressEmergencyContact2Component,
        BtnProcessComponent,
        CardContentComponent,
    ],
  templateUrl: "./emergency-contact-edit.component.html",
  styleUrl: "./emergency-contact-edit.component.scss",
})
export class EmergencyContactEditComponent implements OnInit {
  userDto: UserDto;
  action: String = "view";
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  states: StateCode[] = [];
  countries: CountryCode[] = [];
  relationships = ["Ibu", "Bapa", "Saudara", "Pasangan", "Anak", "Rakan"];
  methods: any[] = [];
  protected readonly salutations = salutationModel;

  @ViewChild(OtpComponent) otpModal: OtpComponent;
  @ViewChild("address1Component")
  address1Component!: AddressEmergencyContact1Component;
  @ViewChild("address2Component")
  address2Component!: AddressEmergencyContact2Component;

  constructor(
    private authService: AuthService,
    private userControllerService: UserControllerService,
    private fb: FormBuilder,
    private commonControllerService: CommonControllerService,
    private sweetAlertService: SweetAlertService,
    private langService: LangService,
  ) {
    this.getState();
    this.getCountry();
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
        this.isLoading = false;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  prepare(): UpsertUserCommand {
    let _model: User = { ...this.userDto } as User;

    if (_model.userProfile.emergencyContactStateId1) {
      _model.userProfile.emergencyContactStateName1 = this.getStateById(
        _model.userProfile.emergencyContactStateId1,
      )?.description;
    }

    if (_model.userProfile.emergencyContactCountryId1) {
      _model.userProfile.emergencyContactCountryName1 = this.getCountryById(
        _model.userProfile.emergencyContactCountryId1,
      )?.description;
    }

    if (_model.userProfile.emergencyContactStateId2) {
      _model.userProfile.emergencyContactStateName2 = this.getStateById(
        _model.userProfile.emergencyContactStateId2,
      )?.description;
    }

    if (_model.userProfile.emergencyContactCountryId2) {
      _model.userProfile.emergencyContactCountryName2 = this.getCountryById(
        _model.userProfile.emergencyContactCountryId2,
      )?.description;
    }

    _model.otpExpiry = null;

    return { appUser: _model };
  }

  onView(): void {
    this.getUserProfile();
    this.action = "view";
  }

  onEdit(): void {
    this.action = "edit";
  }

  onSubmit(form: NgForm) {
    this.methods = [];
    if (this.userDto.userProfile.isEmailVerified) {
      this.methods.push("EMAIL");
    }
    if (this.userDto.userProfile.isPhoneVerified) {
      this.methods.push("SMS");
    }

    if (this.isSubmitting) {
      return;
    }

    const isChildValid1 = this.address1Component.validateForm();
    // const isChildValid2 = this.address2Component.validateForm();

    if (!form.valid || !isChildValid1) {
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

  getState() {
    this.commonControllerService.getStatesGet().subscribe(
      (res) => {
        this.states = res;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  getStateById(id): StateCode {
    return this.states.find((s) => s.id == id);
  }

  getCountry() {
    this.commonControllerService.getCountriesGet().subscribe(
      (res) => {
        this.countries = res;
      },
      (error) => {
        console.log(error);
      },
    );
  }

  getCountryById(id): CountryCode {
    return this.countries.find((s) => s.id == id);
  }

  openOtpModal() {
    this.otpModal.open();
  }

  handleOtp(otpResult: boolean) {
    this.isSubmitting = false;

    if (otpResult) {
      const _command = this.prepare();
      this.userControllerService.upsertUserPost(_command).subscribe(
        (res) => {
          this.userDto = res;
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

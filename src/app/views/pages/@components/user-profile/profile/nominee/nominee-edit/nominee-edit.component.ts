import { Component, OnInit, ViewChild } from "@angular/core";
import { BtnSpinnerComponent } from "../../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../../@shared/card/card-content/card-content.component";
import { CardFooterComponent } from "../../../../../@shared/card/card-footer/card-footer.component";
import { CardHeaderComponent } from "../../../../../@shared/card/card-header/card-header.component";
import { NgClass, NgForOf, NgIf } from "@angular/common";
import { ActivatedRoute, Router } from "@angular/router";
import {
  CommonControllerService,
  CountryCode,
  Nominee,
  NomineeControllerService,
  NomineeDto,
  StateCode,
  UpsertNomineeCommand,
  User,
  UserDto,
} from "../../../../../../../@services/gen";
import { FormsModule, NgForm } from "@angular/forms";
import { AuthService } from "../../../../../../../@services/auth-service";
import { SweetAlertService } from "../../../../../../../@services/sweet-alert.service";
import { TranslatePipe } from "@ngx-translate/core";
import { OtpComponent } from "../../../../../@shared/otp/otp.component";

@Component({
  selector: "app-users-edit",
  standalone: true,
  imports: [
    BtnSpinnerComponent,
    CardComponent,
    CardContentComponent,
    CardFooterComponent,
    CardHeaderComponent,
    NgIf,
    FormsModule,
    NgClass,
    NgForOf,
    TranslatePipe,
    OtpComponent,
  ],
  templateUrl: "./nominee-edit.component.html",
  styleUrl: "./nominee-edit.component.scss",
})
export class NomineeEditComponent implements OnInit {
  id: number | null = null;
  userDto: UserDto;
  isEditMode: boolean = false;
  nomineeDto: NomineeDto;
  isSubmitting: boolean = false;
  isLoading: boolean = false;

  states: StateCode[] = [];
  countries: CountryCode[] = [];
  relationships = ["Ibu", "Bapa", "Saudara", "Pasangan", "Anak", "Rakan"];
  @ViewChild(OtpComponent) otpModal: OtpComponent;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private nomineeControllerService: NomineeControllerService,
    private authService: AuthService,
    private commonControllerService: CommonControllerService,
    private sweetAlertService: SweetAlertService
  ) {
    this.getState();
    this.getCountry();
  }

  ngOnInit(): void {
    this.userDto = this.authService.getUser();
    this.route.queryParams.subscribe((params) => {
      this.id = params["id"] ? Number(params["id"]) : null;
      if (this.id) {
        this.isEditMode = true;
        this.getNominee();
      } else {
        this.isEditMode = false;
        this.initNominee();
      }
    });
  }

  initNominee() {
    this.nomineeDto = {} as NomineeDto;
  }

  getNominee() {
    this.isLoading = true;
    this.nomineeControllerService.getNomineeByIdGet(this.id).subscribe(
      (res) => {
        this.nomineeDto = res;
        this.isLoading = false;
      },
      (error) => {
        this.isLoading = false;
        console.log(error);
      }
    );
  }

  prepare(): UpsertNomineeCommand {
    let _model: Nominee = { ...this.nomineeDto } as Nominee;

    _model.user = {
      id: this.userDto.id,
    } as User;

    if (_model.stateId) {
      _model.stateName = this.getStateById(_model.stateId)?.description;
    }

    if (_model.countryId) {
      _model.countryName = this.getCountryById(_model.countryId)?.description;
    }

    return { nominee: _model };
  }

  onSubmit(form: NgForm) {
    if (this.isSubmitting) {
      return;
    }

    if (!form.form.valid) {
      form.form.markAllAsTouched();
      this.isSubmitting = false;
      return;
    }
    this.sweetAlertService
      .confirmAction(this.isEditMode ? "update" : "create")
      .then((result) => {
        if (result.isConfirmed) {
          this.isSubmitting = true;

          this.openOtpModal();
        } else {
          this.isSubmitting = false;
        }
      });
  }

  protected readonly UserDto = UserDto;

  onBack() {
    if (this.id) {
      this.router.navigateByUrl(
        "/user-profile/profile/nominee/view?id=" + this.id
      );
    } else {
      this.router.navigateByUrl("/user-profile/profile/nominee/list");
    }
  }

  getState() {
    this.commonControllerService.getStatesGet().subscribe(
      (res) => {
        this.states = res;
      },
      (error) => {
        console.log(error);
      }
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
      }
    );
  }

  getCountryById(id): CountryCode {
    return this.countries.find((s) => s.id == id);
  }

  openOtpModal() {
    this.otpModal.open();
  }

  // Proceed with OTP verification
  handleOtp(otpResult: boolean) {
    console.log("OTP received:", otpResult);
    this.isSubmitting = false;

    if (otpResult) {
      const _command = this.prepare();

      this.nomineeControllerService.upsertNomineePost(_command).subscribe(
        (res) => {
          this.nomineeDto = res;
          this.isSubmitting = false;
          if (this.isEditMode) {
            this.sweetAlertService.successMessage("update");
          } else {
            this.sweetAlertService.successMessage("create");
          }

          this.router.navigateByUrl(
            "/user-profile/profile/nominee/view?id=" + this.nomineeDto?.id
          );
        },
        (error) => {
          this.isSubmitting = false;
          if (this.isEditMode) {
            this.sweetAlertService.errorMessage("update");
          } else {
            this.sweetAlertService.errorMessage("create");
          }
        }
      );
    }
  }

  handleOtpCancel() {
    console.log("OTP modal cancelled.");
    this.isSubmitting = false;
  }
}

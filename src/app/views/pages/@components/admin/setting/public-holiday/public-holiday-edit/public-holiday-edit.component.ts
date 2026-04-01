import { Component, OnInit } from "@angular/core";
import { FormsModule, NgForm, ReactiveFormsModule } from "@angular/forms";
import {
  DatePipe,
  KeyValuePipe,
  NgClass,
  NgForOf,
  NgIf,
  NgSwitch,
  NgSwitchCase,
  TitleCasePipe,
} from "@angular/common";
import { TranslatePipe } from "@ngx-translate/core";
import {
  PublicHolidayControllerService, PublicHolidayDto, UpsertPublicHolidayCommand,
} from "../../../../../../../@services/gen";
import { SpinnerComponent } from "../../../../../@shared/spinner/spinner.component";
import { ActivatedRoute, Router } from "@angular/router";
import { SweetAlertService } from "../../../../../../../@services/sweet-alert.service";
import { AuthService } from "../../../../../../../@services/auth-service";
import { FormatAddressPipe } from "../../../../../../../core/pipe/format-address.pipe";
import { HttpClient } from "@angular/common/http";
import { BtnSpinnerComponent } from "../../../../../@shared/btn-spinner/btn-spinner.component";
import { CardComponent } from "../../../../../@shared/card/card/card.component";
import { CardContentComponent } from "../../../../../@shared/card/card-content/card-content.component";
import { CardFooterComponent } from "../../../../../@shared/card/card-footer/card-footer.component";
import { CardHeaderComponent } from "../../../../../@shared/card/card-header/card-header.component";
import {BtnProcessComponent} from "../../../../../@shared/btn-process/btn-process.component";

@Component({
  selector: "app-public-holiday-create",
  standalone: true,
    imports: [
        ReactiveFormsModule,
        NgSwitch,
        NgIf,
        NgSwitchCase,
        NgForOf,
        TranslatePipe,
        FormsModule,
        SpinnerComponent,
        TitleCasePipe,
        KeyValuePipe,
        NgClass,
        DatePipe,
        FormatAddressPipe,
        BtnSpinnerComponent,
        CardComponent,
        CardContentComponent,
        CardFooterComponent,
        CardHeaderComponent,
        BtnProcessComponent,
    ],
  templateUrl: "./public-holiday-edit.component.html",
  styleUrl: "./public-holiday-edit.component.scss",
})
export class PublicHolidayEditComponent implements OnInit {
  isLoading: boolean = false;
  isSubmitting: boolean = false;
  id: number;
  holidayDto: PublicHolidayDto;
  isEditMode = false;
  totalDays: number | null = null;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    protected httpClient: HttpClient,
    private as: AuthService,
    private sa: SweetAlertService,
    private ph: PublicHolidayControllerService) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.id = params["id"] ? Number(params["id"]) : null;
      if (this.id) {
        this.isEditMode = true;
        this.getHolidays();
      } else {
        this.initUser();
      }
    });
  }

  initUser() {
    this.holidayDto = {} as PublicHolidayDto;
  }

  getHolidays() {
    this.isLoading = true;
    this.ph
      .getPublicHolidayGet(this.id)
      .subscribe(
        (res) => {
          this.holidayDto = res;
          this.isLoading = false;
        },
        (error) => {
          this.isLoading = false;
          console.log(error);
        },
      );
  }

  prepare(): UpsertPublicHolidayCommand {
    let _model: PublicHolidayDto = { ...this.holidayDto } as PublicHolidayDto;
    _model.totalDays = this.totalDays;
    return { publicHoliday: _model };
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

    this.sa.confirmAction("update").then((result) => {
      if (result.isConfirmed) {
        this.isSubmitting = true;

        const _command = this.prepare();

        this.ph.upsertPublicHolidayPost(_command)
          .subscribe(
            (res) => {
              this.holidayDto = res;
              this.isSubmitting = false;
              this.sa.successMessage(
                this.isEditMode ? "update" : "create",
              );
              this.router.navigateByUrl(
                "/admin/setting/public-holiday",
              );
            },
            (error) => {
              this.isSubmitting = false;
              this.sa.errorMessage(
                this.isEditMode ? "update" : "create",
                error?.error?.message,
              );
            },
          );
      } else {
        this.isSubmitting = false;
      }
    });
  }

  calculateBusinessDays() {
    if (this.holidayDto.startDate && this.holidayDto.endDate) {
      const start = new Date(this.holidayDto.startDate);
      const end = new Date(this.holidayDto.endDate);

      if (start > end) {
        this.totalDays = 0;
        return;
      }

      let count = 0;
      const current = new Date(start);

      while (current <= end) {
        const day = current.getDay();
        if (day !== 0 && day !== 6) {
          // 0 = Sunday, 6 = Saturday
          count++;
        }
        current.setDate(current.getDate() + 1);
      }

      this.totalDays = count;
    } else {
      this.totalDays = 0;
    }
  }


  onBack() {
    this.router.navigateByUrl("/admin/setting/public-holiday");
  }
}

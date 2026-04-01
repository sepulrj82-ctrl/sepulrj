import { Component, OnInit } from "@angular/core";
import { TranslatePipe } from "@ngx-translate/core";
import { BtnSpinnerComponent } from "../../../@shared/btn-spinner/btn-spinner.component";
import {
  DatePipe,
  KeyValuePipe,
  NgClass,
  NgForOf,
  NgIf,
  NgSwitch,
  NgSwitchCase,
} from "@angular/common";
import { FileUploadComponent } from "../../../@shared/file-upload/file-upload.component";
import { FormatAddressPipe } from "../../../../../core/pipe/format-address.pipe";
import { FormsModule, ReactiveFormsModule } from "@angular/forms";
import { SpinnerComponent } from "../../../@shared/spinner/spinner.component";
import { ActivatedRoute, Router } from "@angular/router";
import { AuthService } from "../../../../../@services/auth-service";
import { SweetAlertService } from "../../../../../@services/sweet-alert.service";
import {
  SyncCurrentBalanceDto,
  UserControllerService,
  UserDto
} from "../../../../../@services/gen";
import {
  VoluntaryFormComponent
} from "../voluntary-form/voluntary-form.component";
import {TcaFormComponent} from "../tca-form/tca-form.component";

@Component({
  selector: "app-contribution-start",
  standalone: true,
  imports: [
    TranslatePipe,
    BtnSpinnerComponent,
    DatePipe,
    FileUploadComponent,
    FormatAddressPipe,
    FormsModule,
    KeyValuePipe,
    NgForOf,
    NgIf,
    NgSwitchCase,
    ReactiveFormsModule,
    SpinnerComponent,
    NgSwitch,
    NgClass,
    VoluntaryFormComponent,
    TcaFormComponent,
  ],
  templateUrl: "./contribution-start.component.html",
  styleUrl: "./contribution-start.component.scss",
})
export class ContributionStartComponent implements OnInit {
  userDto: UserDto;
  id: number;
  isConfirmed = false;
  openingBalance: SyncCurrentBalanceDto;
  isLoading = false;
  isSubmitting = false;
  currentStep = 1;
  pageDisplay: {
    type: string;
    title: string;
    contributionEntitlement: number;
    contributionEntitlementHtml: string;
    term: string;
  } = {
    type: "",
    title: "",
    contributionEntitlement: 0,
    contributionEntitlementHtml: "",
    term: "",
  };

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private as: AuthService,
    private sa: SweetAlertService,
    private usc: UserControllerService,
  ) {
    this.route.queryParams.subscribe((params) => {
      const typeParam = params["type"];

      if (typeParam != null) {
        this.setPageDisplay(typeParam);
      }
    });

    this.userDto = this.as.getUser();
    this.getUser();
  }

  ngOnInit() {}

  setPageDisplay(type: string): void {
    this.pageDisplay.type = type;
    if (this.pageDisplay.type == 'VOLUNTARY') {
      this.pageDisplay.title = "contribution.voluntary.title";
    } else if (this.pageDisplay.type == 'TCA') {
      this.pageDisplay.title = "contribution.addMembers.title";
    }
  }

  getUser() {
    this.usc.getUserByUuidGet(this.userDto?.uuid).subscribe(
      (res) => {
        this.userDto = res;
      },
      (error) => {
        console.log(error);
      },
    );
  }

}

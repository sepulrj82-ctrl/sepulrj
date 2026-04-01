import { Injectable, OnInit } from "@angular/core";
import { UserControllerService, UserDto } from "./gen";
import { AuthService } from "./auth-service";
import { SweetAlertService } from "./sweet-alert.service";
import { ActivatedRoute, Router } from "@angular/router";

@Injectable({
  providedIn: "root",
})
export class ProfileCheckerService implements OnInit {
  userDto: UserDto;
  missingFields: string[];
  disabledNext: boolean = false;

  constructor(
    private us: UserControllerService,
    private as: AuthService,
    private sa: SweetAlertService,
    private router: Router,
    private authService: AuthService,
    private route: ActivatedRoute,
    private sweetAlertService: SweetAlertService,
    private userControllerService: UserControllerService,
  ) {}

  ngOnInit() {}

  triggerProfile() {
    console.log("test");
    this.userDto = this.as.getUser();
    console.log(this.userDto);
    this.getUserProfile();
  }

  checkMissingProfileFields(): string[] {
    const profile = this.userDto?.userProfile;
    if (!profile) return ["User profile is missing."];

    const missingFields: string[] = [];

    const fieldLabels = {
      fullName: "Full Name",
      icNo: "MyKad Number",
      militaryNo: "Military Number",
      phone: "Phone Number",
      email: "Email",
      addressFirstLine: "Address Line 1",
      city: "City",
      postcode: "Postcode",
      stateName: "State",
      countryName: "Country",
      bankAccountName: "Bank Account Name",
      bankAccountNo: "Bank Account Number",
      bankIdType: "Bank Id Type",
      bankIdNo: "Bank Id No",
    };

    for (const [key, label] of Object.entries(fieldLabels)) {
      const value = profile[key];
      if (!value || (typeof value === "string" && value.trim() === "")) {
        missingFields.push(label);
      }
    }
    return missingFields;
  }

  getUserProfile() {
    this.us.getUserByUuidGet(this.userDto.uuid).subscribe(
      (res) => {
        this.userDto = res;

        console.log("asas");

        this.missingFields = this.checkMissingProfileFields();
        if (this.missingFields.length > 0) {
          console.log(this.missingFields);
          this.disabledNext = true;
          this.sa
            .profileUpdateNotificationCannotClose("notify6")
            .then((res) => {
              if (res.isConfirmed) {
                if (
                  this.missingFields.includes("Bank Account Name") ||
                  this.missingFields.includes("Bank Account Number") ||
                  this.missingFields.includes("Bank Id Type") ||
                  this.missingFields.includes("Bank Id No")
                ) {
                  this.router.navigateByUrl("user-profile/profile/bank-info");
                }

                if (
                  this.missingFields.includes("Phone Number") ||
                  this.missingFields.includes("Email") ||
                  this.missingFields.includes("Address Line 1") ||
                  this.missingFields.includes("City") ||
                  this.missingFields.includes("Postcode") ||
                  this.missingFields.includes("State") ||
                  this.missingFields.includes("Country")
                ) {
                  this.router.navigateByUrl(
                    "user-profile/profile/profile-edit",
                  );
                }
              }
            });
        }
      },
      (error) => {
        console.log(error);
      },
    );
  }
}

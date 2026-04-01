import { CommonModule, NgClass } from "@angular/common";
import { Component, OnInit } from "@angular/core";
import {
  ActivatedRoute,
  Route,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from "@angular/router";
import {
  NgbCollapseModule,
  NgbDropdownModule,
} from "@ng-bootstrap/ng-bootstrap";
import { AuthService } from "../../../../../@services/auth-service";
import { TranslatePipe } from "@ngx-translate/core";
import { ProfileEditComponent } from "./profile-edit/profile-edit.component";
import { ServiceInfoComponent } from "./service-info/service-info.component";
import { AccountInfoComponent } from "./account-info/account-info.component";
import { NomineeListComponent } from "./nominee/nominee-list/nominee-list.component";
import { EmergencyContactEditComponent } from "./emergency-contact-edit/emergency-contact-edit.component";
import { PasswordEditComponent } from "./password-edit/password-edit.component";
import { SecurePasswordEditComponent } from "./secure-password-edit/secure-password-edit.component";
import { BankInfoComponent } from "./bank-info/bank-info.component";
import { FormsModule } from "@angular/forms";
import { SweetAlertService } from "../../../../../@services/sweet-alert.service";
import Swal from "sweetalert2";

@Component({
  selector: "app-profile",
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    NgbCollapseModule,
    NgClass,
    TranslatePipe,
    CommonModule,
    ProfileEditComponent,
    ServiceInfoComponent,
    AccountInfoComponent,
    NomineeListComponent,
    EmergencyContactEditComponent,
    PasswordEditComponent,
    SecurePasswordEditComponent,
    BankInfoComponent,
    FormsModule,
    NgbDropdownModule,
  ],
  templateUrl: "./profile.component.html",
  styleUrl: "./profile.component.scss",
})
export class ProfileComponent implements OnInit {
  public isAsideNavCollapsed = true;
  userDto: any;
  userInitials: string = "";
  activeTab: string = "tab1";
  tabs = [
    { key: "tab1", label: "userProfile.title" },
    { key: "tab2", label: "userProfile.service.title" },
    { key: "tab3", label: "userProfile.account.title" },
    // { key: "tab4", label: "userProfile.nominee.title" },
    { key: "tab5", label: "userProfile.emergencyContact.title" },
    { key: "tab6", label: "userProfile.bankInfo.title" },
    { key: "tab7", label: "userProfile.password.title" },
    { key: "tab8", label: "userProfile.secureWord.title" },
  ];
  fullnameWithRank: string;

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private sweetAlertService: SweetAlertService,
  ) {}

  ngOnInit(): void {
    this.userDto = this.authService.getUser();

    if (this.userDto?.userProfile?.fullName) {
      this.userInitials = this.getInitials(this.userDto?.userProfile?.fullName);
    }

    this.authService.getFullUser$().subscribe(userDto => {
      this.userDto = userDto;
      this.fullnameWithRank = `${this.userDto?.userProfile?.salutation ?? ''} ${this.userDto?.userProfile?.srankCodeDescription ?? ''} ${this.userDto?.userProfile?.fullName}`;
    })

    this.route.parent!.queryParams.subscribe((params) => {
      console.log("Child sees (from parent):", params);

      if (params && params.length > 0) {
        this.sweetAlertService.successMessage("update").then((r) => {});
        Swal.fire("Berjaya", "Save", "success");
      }
    });
  }

  setActiveTab(tab: string): void {
    this.activeTab = tab;
  }

  getInitials(name: string): string {
    const titles = [
      "dr",
      "mr",
      "ms",
      "mrs",
      "prof",
      "dato",
      "datuk",
      "tun",
      "tuan",
      "puan",
    ];

    const nameParts = name
      .replace(/\(([^)]+)\)/g, "") // Remove anything in brackets like (DR)
      .trim()
      .split(/\s+/)
      .map((part) => part.replace(/[^a-zA-Z]/g, "")) // Remove punctuation
      .filter(
        (part) => !titles.includes(part.toLowerCase()) && part.length > 0,
      );

    if (nameParts.length >= 2) {
      return (nameParts[0][0] + nameParts[1][0]).toUpperCase();
    } else if (nameParts.length === 1) {
      return nameParts[0][0].toUpperCase();
    }

    return ""; // No usable name parts
  }

  isNomineeActive(): boolean {
    const url = this.router.url;
    return (
      url.includes("/user-profile/profile/nominee/list") ||
      url.includes("/user-profile/profile/nominee/view") ||
      url.includes("/user-profile/profile/nominee/create") ||
      url.includes("/user-profile/profile/nominee/edit")
    );
  }

  getTabLabel(key: string): string {
    const tab = this.tabs.find((t) => t.key === key);
    return tab ? tab.label : "";
  }
}

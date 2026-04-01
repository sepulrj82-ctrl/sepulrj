import { Routes } from "@angular/router";

export default [
  { path: "", redirectTo: "profile", pathMatch: "full" },
  {
    path: "profile",
    loadComponent: () =>
      import("./profile/profile.component").then((c) => c.ProfileComponent),
    children: [
      { path: "", redirectTo: "profile-edit", pathMatch: "full" },
      {
        path: "profile-edit",
        loadComponent: () =>
          import("./profile/profile-edit/profile-edit.component").then(
            (c) => c.ProfileEditComponent,
          ),
      },
      {
        path: "service-info",
        loadComponent: () =>
          import("./profile/service-info/service-info.component").then(
            (c) => c.ServiceInfoComponent,
          ),
      },
      {
        path: "account-info",
        loadComponent: () =>
          import("./profile/account-info/account-info.component").then(
            (c) => c.AccountInfoComponent,
          ),
      },
      {
        path: "nominee",
        children: [
          {
            path: "list",
            loadComponent: () =>
              import(
                "./profile/nominee/nominee-list/nominee-list.component"
              ).then((c) => c.NomineeListComponent),
          },
          {
            path: "create",
            loadComponent: () =>
              import(
                "./profile/nominee/nominee-edit/nominee-edit.component"
              ).then((c) => c.NomineeEditComponent),
          },
          {
            path: "edit",
            loadComponent: () =>
              import(
                "./profile/nominee/nominee-edit/nominee-edit.component"
              ).then((c) => c.NomineeEditComponent),
          },
          {
            path: "view",
            loadComponent: () =>
              import(
                "./profile/nominee/nominee-view/nominee-view.component"
              ).then((c) => c.NomineeViewComponent),
          },
        ],
      },
      {
        path: "beneficiary-edit",
        loadComponent: () =>
          import("./profile/beneficiary-edit/beneficiary-edit.component").then(
            (c) => c.BeneficiaryEditComponent,
          ),
      },
      {
        path: "bank-info",
        loadComponent: () =>
          import("./profile/bank-info/bank-info.component").then(
            (c) => c.BankInfoComponent,
          ),
      },
      {
        path: "emergency-contact-edit",
        loadComponent: () =>
          import(
            "./profile/emergency-contact-edit/emergency-contact-edit.component"
          ).then((c) => c.EmergencyContactEditComponent),
      },
      {
        path: "password-edit",
        loadComponent: () =>
          import("./profile/password-edit/password-edit.component").then(
            (c) => c.PasswordEditComponent,
          ),
      },
      {
        path: "secure-password-edit",
        loadComponent: () =>
          import(
            "./profile/secure-password-edit/secure-password-edit.component"
          ).then((c) => c.SecurePasswordEditComponent),
      },
    ],
  },
] as Routes;

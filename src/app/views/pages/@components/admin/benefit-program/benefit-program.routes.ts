import { Routes } from "@angular/router";

export default [
  { path: "", redirectTo: "list", pathMatch: "full" },
  {
    path: "list",
    loadComponent: () =>
      import("./benefit-program-list/benefit-program-list.component").then(
        (c) => c.BenefitProgramListComponent,
      ),
  },
  {
    path: "edit",
    loadComponent: () =>
      import("./benefit-program-edit/benefit-program-edit.component").then(
        (c) => c.BenefitProgramEditComponent,
      ),
  },
  {
    path: ":id/voucher-settings",
    loadComponent: () =>
      import("./benefit-program-voucher-settings/benefit-program-voucher-settings.component").then(
        (c) => c.BenefitProgramVoucherSettingsComponent,
      ),
  },
  {
    path: ":id/voucher-downloads",
    loadComponent: () =>
      import("./benefit-program-voucher-downloads/benefit-program-voucher-downloads.component").then(
        (c) => c.BenefitProgramVoucherDownloadsComponent,
      ),
  },
] as Routes;

import { Routes } from "@angular/router";

export default [
  { path: "", redirectTo: "list", pathMatch: "full" },
  {
    path: "list",
    loadComponent: () =>
      import("./withdrawal-list/withdrawal-list.component").then(
        (c) => c.WithdrawalListComponent,
      ),
  },
  {
    path: "detail",
    loadComponent: () =>
      import("./withdrawal-detail/withdrawal-detail.component").then(
        (c) => c.WithdrawalDetailComponent,
      ),
  },
] as Routes;

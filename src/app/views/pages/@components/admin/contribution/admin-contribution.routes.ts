import { Routes } from "@angular/router";

export default [
  { path: "", redirectTo: "list", pathMatch: "full" },
  {
    path: "list",
    loadComponent: () =>
      import("./contribution-list/contribution-list.component").then(
        (c) => c.ContributionListComponent,
      ),
  },
  {
    path: "detail",
    loadComponent: () =>
      import("./contribution-detail/contribution-detail.component").then(
        (c) => c.ContributionDetailComponent,
      ),
  },
] as Routes;

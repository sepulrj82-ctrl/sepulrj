import { Routes } from "@angular/router";

export default [
  { path: "", redirectTo: "list", pathMatch: "full" },
  {
    path: "list",
    loadComponent: () =>
      import("./contributor-list/contributor-list.component").then(
        (c) => c.ContributorListComponent,
      ),
  },
  {
    path: "view",
    loadComponent: () =>
      import("./contributor-view/contributor-view.component").then(
        (c) => c.ContributorViewComponent,
      ),
  },
] as Routes;

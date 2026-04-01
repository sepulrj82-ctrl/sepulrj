import { Routes } from "@angular/router";

export default [
  { path: "", redirectTo: "list", pathMatch: "full" },
  {
    path: "list",
    loadComponent: () =>
      import("./banner-management-list/banner-management-list.component").then(
        (c) => c.BannerManagementListComponent,
      ),
  },
  {
    path: "edit",
    loadComponent: () =>
      import("./banner-management-edit/banner-management-edit.component").then(
        (c) => c.BannerManagementEditComponent,
      ),
  },
] as Routes;

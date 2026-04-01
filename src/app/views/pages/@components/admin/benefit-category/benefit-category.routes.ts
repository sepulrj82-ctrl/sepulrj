import { Routes } from "@angular/router";

export default [
  { path: "", redirectTo: "list", pathMatch: "full" },
  {
    path: "list",
    loadComponent: () =>
      import("./benefit-category-list/benefit-category-list.component").then(
        (c) => c.BenefitCategoryListComponent,
      ),
  },
  {
    path: "create",
    loadComponent: () =>
      import("./benefit-category-edit/benefit-category-edit.component").then(
        (c) => c.BenefitCategoryEditComponent,
      ),
  },
  {
    path: "edit",
    loadComponent: () =>
      import("./benefit-category-edit/benefit-category-edit.component").then(
        (c) => c.BenefitCategoryEditComponent,
      ),
  },
] as Routes;
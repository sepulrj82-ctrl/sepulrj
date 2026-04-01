import { Routes } from "@angular/router";

export default [
    {
        path: "",
        redirectTo: "list",
        pathMatch: "full"
    },
    {
        path: "list",
        loadComponent: () =>
            import("./benefit-vendor-list/benefit-vendor-list.component").then(
                (c) => c.BenefitVendorListComponent
            ),
    },
    // The "Add" Page
    {
        path: "add",
        loadComponent: () =>
            import("./benefit-vendor-edit/benefit-vendor-edit.component").then(
                (c) => c.BenefitVendorEditComponent
            ),
    },
    // The "Edit" Page (with ID)
    {
        path: "edit/:id",
        loadComponent: () =>
            import("./benefit-vendor-edit/benefit-vendor-edit.component").then(
                (c) => c.BenefitVendorEditComponent
            ),
    },
] as Routes;
import { Routes } from "@angular/router";

export default [
    { path: "", redirectTo: "list", pathMatch: "full" },
    {
        path: "list",
        loadComponent: () =>
            import(
                "./location-list/location-list.component"
                ).then((c) => c.LocationListComponent),
    },
    {
        path: "edit",
        loadComponent: () =>
            import(
                "./location-edit/location-edit.component"
                ).then((c) => c.LocationEditComponent),
    },
] as Routes;

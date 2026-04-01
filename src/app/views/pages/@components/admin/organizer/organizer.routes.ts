import { Routes } from "@angular/router";

export default [
    { path: "", redirectTo: "list", pathMatch: "full" },
     {
         path: "list",
         loadComponent: () =>
             import("./organizer-list/organizer-list.component").then(
                 (c) => c.OrganizerListComponent,
             ),
     },
     {
         path: "edit",
         loadComponent: () =>
             import("./organizer-edit/organizer-edit.component").then(
                 (c) => c.OrganizerEditComponent,
             ),
     },
] as Routes;

import { Routes } from "@angular/router";

export default [
    { path: "", redirectTo: "list", pathMatch: "full" },
    {
        path: "list",
        loadComponent: () =>
            import("./announcement-list/announcement-list.component").then(
                (c) => c.AnnouncementListComponent,
            ),
    },
    {
        path: "edit",
        loadComponent: () =>
            import("./announcement-edit/announcement-edit.component").then(
                (c) => c.AnnouncementEditComponent,
            ),
    },

    {
        path: "detail", // The full path will be: /admin/announcement/detail
        loadComponent: () =>
            import("./announcement-detail/announcement-detail.component").then(
                (c) => c.AnnouncementDetailComponent,
            ),
    },
] as Routes;

import { Routes } from "@angular/router";

export default [
    { path: "", redirectTo: "list", pathMatch: "full" },
    {
        path: "list",
        loadComponent: () =>
            import(
                "@views/pages/@components/admin/contact-us/social-link/social-link-list/social-link-list.component"
                ).then((c) => c.SocialLinkListComponent),
    },
    {
        path: "edit",
        loadComponent: () =>
            import(
                "@views/pages/@components/admin/contact-us/social-link/social-link-edit/social-link-edit.component"
                ).then((c) => c.SocialLinkEditComponent),
    },
] as Routes;
